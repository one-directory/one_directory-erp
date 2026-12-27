'use client';

import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Field, FieldNote, inputStyles } from '@/components/ui/Field';
import { PROPERTY_FIELDS } from '@/lib/property-fields';
import { cancellationText } from '@/lib/shore-listing';

/** Days and refunds as they are typed. The server gets them as numbers. */
export type TypedRule = { daysBefore: string; refundPercent: string };

interface CancellationEditorProps {
  value: TypedRule[];
  error?: string;
  onChange: (rules: TypedRule[]) => void;
}

const NO_REFUNDS: TypedRule[] = [{ daysBefore: '0', refundPercent: '0' }];

function guestText(rules: TypedRule[]) {
  try {
    return cancellationText(PROPERTY_FIELDS.cancellationRules(rules));
  } catch {
    return ''; // still being typed
  }
}

export function CancellationEditor({ value, error, onChange }: CancellationEditorProps) {
  const [terms, setTerms] = useState(() => {
    if (value.length === 0) return 'undecided';
    return guestText(value) === cancellationText([{ daysBefore: 0, refundPercent: 0 }]) ? 'none' : 'steps';
  });
  const summary = guestText(value);

  const chooseTerms = (choice: string) => {
    setTerms(choice);
    if (choice === 'undecided') onChange([]);
    if (choice === 'none') onChange(NO_REFUNDS);
    if (choice === 'steps') onChange([{ daysBefore: '', refundPercent: '100' }]);
  };

  const change = (index: number, part: Partial<TypedRule>) =>
    onChange(value.map((rule, i) => (i === index ? { ...rule, ...part } : rule)));

  return (
    <div className="space-y-3">
      <Field
        label="Refund when a guest cancels"
        value={terms}
        onChange={chooseTerms}
        options={[
          { value: 'undecided', label: 'Not decided yet' },
          { value: 'none', label: 'No refunds' },
          { value: 'steps', label: 'Depends on how early they cancel' },
        ]}
      />

      {terms === 'steps' && (
        <div className="space-y-4 sm:space-y-2">
          {value.map((rule, index) => (
            <div key={index} className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-[#3D4E5C]">
              <span>At least</span>
              <input
                value={rule.daysBefore}
                inputMode="numeric"
                placeholder="7"
                aria-label={`Step ${index + 1}: days before arrival`}
                aria-invalid={Boolean(error)}
                className={`${inputStyles(error)} max-w-16 text-center`}
                onChange={(event) => change(index, { daysBefore: event.target.value })}
              />
              <span>days before arrival, refund</span>
              <input
                value={rule.refundPercent}
                inputMode="numeric"
                placeholder="100"
                aria-label={`Step ${index + 1}: percent refunded`}
                aria-invalid={Boolean(error)}
                className={`${inputStyles(error)} max-w-16 text-center`}
                onChange={(event) => change(index, { refundPercent: event.target.value })}
              />
              <span>%</span>
              {value.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove step ${index + 1}`}
                  onClick={() => onChange(value.filter((_, i) => i !== index))}
                  className="p-1.5 text-[#6B7A87] hover:text-[#8B3A3A] hover:bg-[#F5EAEA] rounded-[2px] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            icon={<Plus className="w-3.5 h-3.5" />}
            onClick={() => onChange([...value, { daysBefore: '', refundPercent: '' }])}
          >
            Add a step
          </Button>
        </div>
      )}

      <FieldNote error={error} />
      {summary && !error && (
        <p className="text-xs text-[#3D4E5C] bg-[#F8F6F1] border-l-2 border-[#2E6E8E] px-3 py-2">
          Guests will read: “{summary}”
        </p>
      )}
    </div>
  );
}
