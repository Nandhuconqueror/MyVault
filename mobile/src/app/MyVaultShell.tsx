import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, typography } from '../core/theme/tokens';
import { CalendarEventInput, CalendarEventSummary, filterEventsForRange } from '../domain/calendar/CalendarModels';
import { CalendarUseCases } from '../domain/calendar/CalendarUseCases';
import { CardInput, CardSummary } from '../domain/cards/CardModels';
import { CardUseCases } from '../domain/cards/CardUseCases';
import { FieldCryptoService } from '../domain/crypto/FieldCryptoService';
import { MvaultContainer } from '../domain/crypto/MvaultContainer';
import { DocumentInput, DocumentSummary } from '../domain/documents/DocumentModels';
import { DocumentUseCases } from '../domain/documents/DocumentUseCases';
import { ReminderInput, ReminderSummary } from '../domain/reminders/ReminderModels';
import { ReminderUseCases } from '../domain/reminders/ReminderUseCases';
import { IRandomBytesGenerator, ISecureKeyStore } from '../domain/vault/types';
import { VaultKeyManager } from '../domain/vault/VaultKeyManager';
import { SignInScreen } from '../features/auth/SignInScreen';
import { WelcomeScreen } from '../features/auth/WelcomeScreen';
import { CalendarScreen } from '../features/calendar/CalendarScreen';
import { EventFormScreen } from '../features/calendar/EventFormScreen';
import { CardDetailScreen } from '../features/cards/CardDetailScreen';
import { CardFormScreen } from '../features/cards/CardFormScreen';
import { CardListScreen } from '../features/cards/CardListScreen';
import { DocumentDetailScreen } from '../features/documents/DocumentDetailScreen';
import { DocumentFormScreen } from '../features/documents/DocumentFormScreen';
import { DocumentListScreen } from '../features/documents/DocumentListScreen';
import { ReminderFormScreen } from '../features/reminders/ReminderFormScreen';
import { NotificationSettingsScreen } from '../features/settings/NotificationSettingsScreen';
import { RecoveryAndExportScreen } from '../features/settings/RecoveryAndExportScreen';
import { SecuritySettingsScreen } from '../features/settings/SecuritySettingsScreen';
import { HomeDashboardScreen } from '../features/vault/HomeDashboardScreen';
import { VaultOverviewScreen } from '../features/vault/VaultOverviewScreen';
import { VaultSetupScreen } from '../features/vault/VaultSetupScreen';
import { VaultUnlockScreen } from '../features/vault/VaultUnlockScreen';
import { SubtleAesGcmAdapter } from '../infrastructure/crypto/SubtleAesGcmAdapter';
import { LocalVaultStorage } from '../infrastructure/storage/LocalVaultDatabase';

type Stage = 'welcome' | 'signin' | 'setup' | 'unlock' | 'main';
type MainTab = 'home' | 'vault' | 'calendar' | 'settings';
type SubScreen =
  | 'none'
  | 'cards'
  | 'cardForm'
  | 'cardDetail'
  | 'docs'
  | 'docForm'
  | 'docDetail'
  | 'reminderForm'
  | 'eventForm'
  | 'notifSettings'
  | 'recovery';

class FallbackSecureStore implements ISecureKeyStore {
  private map = new Map<string, string>();
  async setSecret(k: string, v: string) {
    this.map.set(k, v);
  }
  async getSecret(k: string) {
    return this.map.get(k) ?? null;
  }
  async deleteSecret(k: string) {
    this.map.delete(k);
  }
}

class FallbackRng implements IRandomBytesGenerator {
  generateBytes(length: number): Uint8Array {
    const out = new Uint8Array(length);
    for (let i = 0; i < length; i++) {
      out[i] = Math.floor(Math.random() * 256);
    }
    return out;
  }
}

function makeUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.floor(Math.random() * 16);
    /* eslint-disable no-bitwise */
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    /* eslint-enable no-bitwise */
    return v.toString(16);
  });
}

interface MyVaultShellProps {
  secureStore?: ISecureKeyStore;
}

export function MyVaultShell({ secureStore }: MyVaultShellProps) {
  const [stage, setStage] = useState<Stage>('welcome');
  const [tab, setTab] = useState<MainTab>('home');
  const [subScreen, setSubScreen] = useState<SubScreen>('none');
  const [isObscured, setIsObscured] = useState(false);

  const [cards, setCards] = useState<CardSummary[]>([]);
  const [selectedCard, setSelectedCard] = useState<CardSummary | null>(null);
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<DocumentSummary | null>(null);
  const [reminders, setReminders] = useState<ReminderSummary[]>([]);
  const [events, setEvents] = useState<CalendarEventSummary[]>([]);

  const storeRef = useRef<ISecureKeyStore>(secureStore ?? new FallbackSecureStore());
  const services = useMemo(() => {
    const rng = new FallbackRng();
    const vaultKeys = new VaultKeyManager(
      storeRef.current,
      rng,
      async (p, s) => `${p}:${s}`,
    );
    const crypto = new SubtleAesGcmAdapter();
    const fieldCrypto = new FieldCryptoService(crypto);
    const mvault = new MvaultContainer(crypto);
    const localDb = new LocalVaultStorage();
    const cardUseCases = new CardUseCases(vaultKeys, fieldCrypto, localDb, makeUuid);
    const docUseCases = new DocumentUseCases(
      vaultKeys,
      fieldCrypto,
      mvault,
      localDb,
      {
        saveMvaultFile: async id => `${id}.mvault`,
        readMvaultFile: async () => null,
        deleteMvaultFile: async () => {},
      },
      {
        writeTempPreview: async id => `/tmp/${id}`,
        cleanupTempPreview: async () => {},
        cleanupAllPreviews: async () => {},
      },
      'local-user',
      makeUuid,
    );
    const reminderUseCases = new ReminderUseCases(
      vaultKeys,
      fieldCrypto,
      {
        scheduleReminderNotification: async () => {},
        cancelReminderNotifications: async () => {},
      },
      makeUuid,
    );
    const calendarUseCases = new CalendarUseCases(vaultKeys, fieldCrypto, makeUuid);

    return { vaultKeys, localDb, cardUseCases, docUseCases, reminderUseCases, calendarUseCases };
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        setIsObscured(true);
        if (stage === 'main') {
          services.vaultKeys.lock();
          setStage('unlock');
        }
      } else {
        setIsObscured(false);
      }
    });
    return () => sub.remove();
  }, [stage, services]);

  if (isObscured) {
    return (
      <View style={styles.obscured}>
        <Text style={styles.obscuredTitle}>MyVault Locked</Text>
      </View>
    );
  }

  if (stage === 'welcome') {
    return <WelcomeScreen onGetStarted={() => setStage('signin')} />;
  }

  if (stage === 'signin') {
    return <SignInScreen onSignIn={async () => setStage('setup')} />;
  }

  if (stage === 'setup') {
    return (
      <VaultSetupScreen
        onCompleteSetup={async passcode => {
          await services.vaultKeys.initializeVault(passcode);
          await services.localDb.open(services.vaultKeys.getActiveSqlCipherKey());
          setStage('main');
        }}
      />
    );
  }

  if (stage === 'unlock') {
    return (
      <VaultUnlockScreen
        onUnlockBiometrics={async () => {
          const ok = await services.vaultKeys.unlockWithBiometrics();
          if (ok) {
            await services.localDb.open(services.vaultKeys.getActiveSqlCipherKey());
            setStage('main');
          }
          return ok;
        }}
        onUnlockPasscode={async passcode => {
          const ok = await services.vaultKeys.unlockWithPasscode(passcode);
          if (ok) {
            await services.localDb.open(services.vaultKeys.getActiveSqlCipherKey());
            setStage('main');
          }
          return ok;
        }}
      />
    );
  }

  const renderMainBody = () => {
    if (subScreen === 'cards') {
      return (
        <CardListScreen
          cards={cards}
          onAddCard={() => setSubScreen('cardForm')}
          onSelectCard={card => {
            setSelectedCard(card);
            setSubScreen('cardDetail');
          }}
        />
      );
    }

    if (subScreen === 'cardForm') {
      return (
        <CardFormScreen
          onCancel={() => setSubScreen('cards')}
          onSave={async (input: CardInput) => {
            const added = await services.cardUseCases.addCard(input);
            setCards(prev => [added, ...prev]);
            setSubScreen('cards');
          }}
        />
      );
    }

    if (subScreen === 'cardDetail' && selectedCard) {
      return (
        <CardDetailScreen
          card={selectedCard}
          onReauthenticateAndReveal={() =>
            services.cardUseCases.revealCardSecrets(selectedCard.vaultItemId)
          }
          onArchive={async () => {
            await services.cardUseCases.archiveCard(selectedCard.vaultItemId);
            setCards(prev => prev.filter(c => c.vaultItemId !== selectedCard.vaultItemId));
            setSubScreen('cards');
          }}
          onDelete={async () => {
            await services.cardUseCases.deleteCard(selectedCard.vaultItemId);
            setCards(prev => prev.filter(c => c.vaultItemId !== selectedCard.vaultItemId));
            setSubScreen('cards');
          }}
        />
      );
    }

    if (subScreen === 'docs') {
      return (
        <DocumentListScreen
          documents={documents}
          onAddDocument={() => setSubScreen('docForm')}
          onSelectDocument={doc => {
            setSelectedDoc(doc);
            setSubScreen('docDetail');
          }}
        />
      );
    }

    if (subScreen === 'docForm') {
      return (
        <DocumentFormScreen
          onCancel={() => setSubScreen('docs')}
          onSave={async (input: DocumentInput) => {
            const added = await services.docUseCases.addDocument(input);
            setDocuments(prev => [added, ...prev]);
            setSubScreen('docs');
          }}
        />
      );
    }

    if (subScreen === 'docDetail' && selectedDoc) {
      return (
        <DocumentDetailScreen
          document={selectedDoc}
          attachments={[]}
          onReauthenticateAndReveal={() =>
            services.docUseCases.revealDocumentSecrets(selectedDoc.vaultItemId)
          }
          onOpenAttachmentPreview={att => services.docUseCases.openAttachmentPreview(att)}
          onDelete={async () => {
            setDocuments(prev => prev.filter(d => d.vaultItemId !== selectedDoc.vaultItemId));
            setSubScreen('docs');
          }}
        />
      );
    }

    if (subScreen === 'reminderForm') {
      return (
        <ReminderFormScreen
          onCancel={() => setSubScreen('none')}
          onSave={async (input: ReminderInput) => {
            const created = await services.reminderUseCases.createReminder(input);
            setReminders(prev => [created, ...prev]);
            setSubScreen('none');
          }}
        />
      );
    }

    if (subScreen === 'eventForm') {
      return (
        <EventFormScreen
          onCancel={() => setSubScreen('none')}
          onSave={async (input: CalendarEventInput) => {
            const created = await services.calendarUseCases.addEvent(input);
            setEvents(prev => [created, ...prev]);
            setSubScreen('none');
          }}
        />
      );
    }

    if (subScreen === 'notifSettings') {
      return (
        <NotificationSettingsScreen
          permissionGranted={true}
          initialPaymentEnabled={true}
          initialCalendarEnabled={true}
          onSave={async () => setSubScreen('none')}
        />
      );
    }

    if (subScreen === 'recovery') {
      return (
        <RecoveryAndExportScreen
          onSetupRecoveryPassphrase={async () => {}}
          onExportEncryptedVault={async () => {}}
          onDeleteAccount={async () => {
            await services.vaultKeys.wipeLocalKeys();
            setCards([]);
            setDocuments([]);
            setReminders([]);
            setEvents([]);
            setSubScreen('none');
            setStage('welcome');
          }}
        />
      );
    }

    if (tab === 'vault') {
      return (
        <VaultOverviewScreen
          cards={cards}
          documents={documents}
          onOpenCards={() => setSubScreen('cards')}
          onOpenDocuments={() => setSubScreen('docs')}
        />
      );
    }

    if (tab === 'calendar') {
      const year = new Date().getUTCFullYear();
      const occurrences = filterEventsForRange(events, `${year}-01-01`, `${year}-12-31`);
      return (
        <CalendarScreen
          occurrences={occurrences}
          onAddEvent={() => setSubScreen('eventForm')}
        />
      );
    }

    if (tab === 'settings') {
      return (
        <SecuritySettingsScreen
          devices={[
            {
              deviceId: 'local-device',
              deviceName: 'This Android/iOS Device',
              platform: 'Android',
              pushEnabled: true,
            },
          ]}
          currentDeviceId="local-device"
          onRevokeDevice={async () => {}}
          onOpenRecovery={() => setSubScreen('recovery')}
          onOpenExportDelete={() => setSubScreen('recovery')}
          onLockVault={() => {
            services.vaultKeys.lock();
            setStage('unlock');
          }}
        />
      );
    }

    const year = new Date().getUTCFullYear();
    const upcomingOccasions = filterEventsForRange(events, `${year}-01-01`, `${year}-12-31`).slice(0, 5);
    return (
      <HomeDashboardScreen
        upcomingPayments={reminders.slice(0, 5)}
        upcomingOccasions={upcomingOccasions}
        onQuickAddCard={() => {
          setTab('vault');
          setSubScreen('cardForm');
        }}
        onQuickAddDocument={() => {
          setTab('vault');
          setSubScreen('docForm');
        }}
        onQuickAddReminder={() => setSubScreen('reminderForm')}
        onQuickAddEvent={() => setSubScreen('eventForm')}
        onOpenSettings={() => {
          setTab('settings');
          setSubScreen('none');
        }}
      />
    );
  };

  return (
    <View style={styles.root}>
      <View style={styles.body}>{renderMainBody()}</View>
      <View style={styles.tabBar}>
        {(
          [
            { key: 'home', label: 'Home' },
            { key: 'vault', label: 'Vault' },
            { key: 'calendar', label: 'Calendar' },
            { key: 'settings', label: 'Settings' },
          ] as Array<{ key: MainTab; label: string }>
        ).map(t => (
          <Pressable
            key={t.key}
            accessibilityRole="button"
            style={styles.tabItem}
            onPress={() => {
              setTab(t.key);
              setSubScreen('none');
            }}
          >
            <Text style={[styles.tabLabel, tab === t.key && styles.tabLabelActive]}>
              {t.label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  body: { flex: 1 },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    minHeight: 56,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { fontSize: typography.scale.small, color: colors.textSecondary, fontWeight: '600' },
  tabLabelActive: { color: colors.primary },
  obscured: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  obscuredTitle: { color: colors.surface, fontSize: typography.scale.title, fontWeight: '700' },
});
