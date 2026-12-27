'use client';

import React, { useState } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmModalProps {
  title: string;
  confirmLabel: string;
  /** Does it, and says whether it worked. The window closes only when it did. */
  onConfirm: () => Promise<boolean>;
  onClose: () => void;
  children: React.ReactNode;
}

/** Asks before something is taken away. */
export function ConfirmModal({ title, confirmLabel, onConfirm, onClose, children }: ConfirmModalProps) {
  const [working, setWorking] = useState(false);

  const confirm = async () => {
    setWorking(true);
    const worked = await onConfirm();
    setWorking(false);
    if (worked) onClose();
  };

  return (
    <Modal
      isOpen
      title={title}
      maxWidth="sm"
      onClose={() => !working && onClose()}
      footer={
        <>
          <Button variant="outline" size="sm" autoFocus onClick={onClose} disabled={working}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" onClick={confirm} loading={working}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Modal>
  );
}
