"use client";

import { useRef, useState } from "react";
import { Select } from "@base-ui/react/select";

export interface WorkspaceOption {
  value: string;
  label: string;
  group?: string;
  disabled?: boolean;
}

/** Styled popup and native keyboard behavior from Base UI, including in a dialog. */
export function WorkspaceSelect({
  label,
  value,
  options,
  onChange,
  className = "",
}: {
  label: string;
  value: string;
  options: WorkspaceOption[];
  onChange: (value: string) => void;
  className?: string;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const groups = [...new Set(options.map((option) => option.group ?? ""))];
  return (
    <Select.Root
      items={options}
      value={value}
      modal={false}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
      onOpenChange={(open) => {
        if (open) setContainer(trigger.current?.closest("dialog") ?? null);
      }}
    >
      <Select.Trigger
        ref={trigger}
        className={`select-trigger ${className}`}
        aria-label={label}
      >
        <Select.Value className="select-value" />
        <Select.Icon className="select-chevron">
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="m4 6 4 4 4-4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal container={container ?? undefined}>
        <Select.Positioner
          className="select-positioner"
          sideOffset={8}
          align="start"
          alignItemWithTrigger={false}
        >
          <Select.Popup className="select-popup">
            <Select.List className="select-list">
              {groups.map((group) => (
                <Select.Group key={group}>
                  {group && (
                    <Select.GroupLabel className="select-group-label">
                      {group}
                    </Select.GroupLabel>
                  )}
                  {options
                    .filter((option) => (option.group ?? "") === group)
                    .map((option) => (
                      <Select.Item
                        key={option.value}
                        value={option.value}
                        disabled={option.disabled}
                        className="select-item"
                      >
                        <Select.ItemText>{option.label}</Select.ItemText>
                        <Select.ItemIndicator className="select-check">
                          <svg
                            width="14"
                            height="14"
                            viewBox="0 0 16 16"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              d="m3 8 3 3 7-7"
                              stroke="currentColor"
                              strokeWidth="1.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </Select.ItemIndicator>
                      </Select.Item>
                    ))}
                </Select.Group>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
