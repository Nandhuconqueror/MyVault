import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import { DocumentDetailScreen } from '../src/features/documents/DocumentDetailScreen';
import { DocumentFormScreen } from '../src/features/documents/DocumentFormScreen';
import { DocumentListScreen } from '../src/features/documents/DocumentListScreen';

describe('Document Screens', () => {
  it('DocumentListScreen displays masked document number and attachment count', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <DocumentListScreen
          documents={[
            {
              vaultItemId: 'd1',
              category: 'PAN',
              displayName: 'Personal PAN',
              maskedNumber: '•••• 234F',
              attachmentCount: 1,
              updatedAt: new Date().toISOString(),
            },
          ]}
          onSelectDocument={() => {}}
          onAddDocument={() => {}}
        />,
      );
    });

    const json = JSON.stringify(tree.toJSON());
    expect(json).toContain('Personal PAN');
    expect(json).toContain('•••• 234F');
    expect(json).toContain('1 encrypted file');
  });

  it('DocumentFormScreen renders .mvault encryption reassurance', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <DocumentFormScreen onSave={async () => {}} onCancel={() => {}} />,
      );
    });
    expect(JSON.stringify(tree.toJSON())).toContain('.mvault container');
  });

  it('DocumentDetailScreen hides full document number by default and shows verification disclaimer', async () => {
    let tree!: ReactTestRenderer.ReactTestRenderer;
    await ReactTestRenderer.act(async () => {
      tree = ReactTestRenderer.create(
        <DocumentDetailScreen
          document={{
            vaultItemId: 'd1',
            category: 'PAN',
            displayName: 'Personal PAN',
            maskedNumber: '•••• 234F',
            attachmentCount: 0,
            updatedAt: new Date().toISOString(),
          }}
          attachments={[]}
          onReauthenticateAndReveal={async () => ({ documentNumber: 'ABCDE1234F' })}
          onOpenAttachmentPreview={async () => ({ tempPreviewPath: '/tmp/a', cleanup: async () => {} })}
          onDelete={async () => {}}
        />,
      );
    });

    const json = JSON.stringify(tree.toJSON());
    expect(json).toContain('•••• 234F');
    expect(json).not.toContain('ABCDE1234F');
    expect(json).toContain('does not verify official document validity');
  });
});
