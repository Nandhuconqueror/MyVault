import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { CardDetailScreen } from '../src/features/cards/CardDetailScreen';
import { CardFormScreen } from '../src/features/cards/CardFormScreen';
import { CardListScreen } from '../src/features/cards/CardListScreen';

describe('Card Screens', () => {
  it('CardFormScreen shows security warning and has no CVV/PIN inputs', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <CardFormScreen onSave={async () => {}} onCancel={() => {}} />,
      );
    });

    const json = JSON.stringify(tree.toJSON());
    expect(json).toContain('Do not enter CVV/CVC, ATM PIN, UPI PIN or OTP');
    const inputs = tree.root.findAllByProps({ accessibilityLabel: 'CVV' });
    expect(inputs).toHaveLength(0);
  });

  it('CardListScreen displays masked card number', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <CardListScreen
          cards={[
            {
              vaultItemId: 'c1',
              cardType: 'Credit',
              nickname: 'Primary',
              issuer: 'ICICI',
              network: 'Visa',
              maskedNumber: '•••• 4242',
              lastFour: '4242',
              expiryDisplay: '12/28',
              updatedAt: new Date().toISOString(),
            },
          ]}
          onSelectCard={() => {}}
          onAddCard={() => {}}
        />,
      );
    });

    const json = JSON.stringify(tree.toJSON());
    expect(json).toContain('•••• 4242');
    expect(json).toContain('Primary');
  });

  it('CardDetailScreen masks card number by default', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <CardDetailScreen
          card={{
            vaultItemId: 'c1',
            cardType: 'Credit',
            nickname: 'Primary',
            issuer: 'ICICI',
            network: 'Visa',
            maskedNumber: '•••• 4242',
            lastFour: '4242',
            expiryDisplay: '12/28',
            updatedAt: new Date().toISOString(),
          }}
          onReauthenticateAndReveal={async () => ({ cardNumber: '4111222233334242' })}
          onArchive={async () => {}}
          onDelete={async () => {}}
        />,
      );
    });

    const json = JSON.stringify(tree.toJSON());
    expect(json).toContain('•••• 4242');
    expect(json).not.toContain('4111222233334242');
  });
});
