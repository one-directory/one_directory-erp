'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';

interface FormModalProps {
  title: string;
  subtitle?: string;
  saveLabel: string;
  maxWidth?: React.ComponentProps<typeof Modal>['maxWidth'];
  /** Something has been typed, so closing asks first. */
  changed: boolean;
  /** Saves the form. Gives back a sentence when something is wrong; the form then stays open. */
  onSave: () => Promise<string | undefined>;
  onClose: () => void;
  children: React.ReactNode;
}

/** A form in a window. It stays open until the server has saved, and never drops typed text unasked. */
export function FormModal({
  title,
  subtitle,
  saveLabel,
  maxWidth = '2xl',
  changed,
  onSave,
  onClose,
  children,
}: FormModalProps) {
  const formId = useId();
  const form = useRef<HTMLFormElement>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string>();
  const [askBeforeClosing, setAskBeforeClosing] = useState(false);

  // Starts in the first field. On a touch screen the form itself is enough: a field would bring up
  // the keyboard and cover half the window.
  useEffect(() => {
    const hasMouse = window.matchMedia('(pointer: fine)').matches;
    const firstField = form.current?.querySelector<HTMLElement>('input, textarea, select');
    (hasMouse && firstField ? firstField : form.current)?.focus({ preventScroll: true });
  }, []);

  const close = () => {
    if (saving) return;
    if (changed) setAskBeforeClosing(true);
    else onClose();
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setProblem(undefined);
    const whatIsWrong = await onSave();
    setSaving(false);
    setProblem(whatIsWrong);
    // Wait for the fields to be marked, then go to the first one that needs attention.
    if (whatIsWrong) {
      requestAnimationFrame(() =>
        form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
      );
    }
  };

  const keepEditing = () => {
    setAskBeforeClosing(false);
    form.current?.focus({ preventScroll: true });
  };

  // "Close without saving" stays away from where "Cancel" was, so a double-click can't press both.
  const footer = askBeforeClosing ? (
    <div className="grow flex flex-wrap items-center gap-3" role="alert">
      <p className="text-xs font-semibold text-[#1E2A32]">Close without saving what you typed?</p>
      <Button variant="danger" size="sm" onClick={onClose}>
        Close without saving
      </Button>
      <Button variant="outline" size="sm" className="ml-auto" autoFocus onClick={keepEditing}>
        Keep editing
      </Button>
    </div>
  ) : (
    <>
      <p className="text-xs text-[#8B3A3A] font-medium mr-auto" role="alert">
        {problem}
      </p>
      <Button variant="outline" size="sm" onClick={close} disabled={saving}>
        Cancel
      </Button>
      <Button type="submit" form={formId} variant="primary" size="sm" loading={saving}>
        {saveLabel}
      </Button>
    </>
  );

  return (
    <Modal isOpen onClose={close} title={title} subtitle={subtitle} maxWidth={maxWidth} footer={footer}>
      <form
        ref={form}
        id={formId}
        tabIndex={-1}
        onSubmit={save}
        noValidate
        className="space-y-6 outline-none"
      >
        {children}
      </form>
    </Modal>
  );
}
