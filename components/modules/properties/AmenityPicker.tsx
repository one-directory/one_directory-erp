'use client';

import React, { useId, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FieldNote, inputStyles, labelStyles } from '@/components/ui/Field';
import { amenityName } from '@/lib/property-fields';

interface AmenityPickerProps {
  presets: string[];
  value: string[];
  error?: string;
  onChange: (amenities: string[]) => void;
}

export function AmenityPicker({ presets, value, error, onChange }: AmenityPickerProps) {
  const id = useId();
  const [typed, setTyped] = useState('');

  const toggle = (name: string) =>
    onChange(value.includes(name) ? value.filter((item) => item !== name) : [...value, name]);

  const addTyped = () => {
    const name = amenityName(typed);
    if (name && !value.includes(name)) onChange([...value, name]);
    setTyped('');
  };

  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {[...presets, ...value.filter((name) => !presets.includes(name))].map((name) => {
          const chosen = value.includes(name);
          return (
            <button
              key={name}
              type="button"
              aria-pressed={chosen}
              onClick={() => toggle(name)}
              className={`px-2.5 py-1.5 text-xs font-medium border rounded-[2px] transition-colors cursor-pointer ${
                chosen
                  ? 'bg-[#2E6E8E] text-white border-[#2E6E8E]'
                  : 'bg-white text-[#3D4E5C] border-[#D8D2C8] hover:border-[#2E6E8E]'
              }`}
            >
              {name}
            </button>
          );
        })}
      </div>
      <label htmlFor={id} className={`${labelStyles} mt-4`}>
        Something else
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          value={typed}
          placeholder="Such as Hammocks"
          className={inputStyles(error)}
          onChange={(event) => setTyped(event.target.value)}
          onBlur={addTyped} // so that nothing typed is lost when "Add" isn't pressed
          onKeyDown={(event) => {
            if (event.key !== 'Enter') return;
            event.preventDefault(); // Enter would save the whole form
            addTyped();
          }}
        />
        <Button variant="outline" size="sm" icon={<Plus className="w-3.5 h-3.5" />} type="button" onClick={addTyped}>
          Add
        </Button>
      </div>
      <FieldNote error={error} />
    </div>
  );
}
