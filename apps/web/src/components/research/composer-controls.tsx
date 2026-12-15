"use client";

import { useEffect, useState } from "react";
import {
  Dropdown,
  DropdownItem,
  DropdownLabel,
  Icon,
  type IconName,
} from "@kryomrag/ui";

import { demoModels } from "@/lib/demo-data";
import type { ModeTemplate } from "@/lib/types";

interface ComposerControlsProps {
  mode: ModeTemplate;
  onOpenModePicker: () => void;
}

export function ComposerControls({
  mode,
  onOpenModePicker,
}: ComposerControlsProps) {
  const [sourceScope, setSourceScope] = useState("All sources");
  const [searchScope, setSearchScope] = useState("Hybrid");
  const [modelId, setModelId] = useState(demoModels[0].id);
  const [modeValues, setModeValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      mode.controls.map((control) => [control.id, control.defaultValue]),
    ),
  );

  useEffect(() => {
    setModeValues(
      Object.fromEntries(
        mode.controls.map((control) => [control.id, control.defaultValue]),
      ),
    );
  }, [mode]);

  const model = demoModels.find((option) => option.id === modelId) ?? demoModels[0];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <ControlDropdown
        icon="database"
        label="Sources"
        onSelect={setSourceScope}
        options={["All sources", "Selected collections", "Current project"]}
        value={sourceScope}
      />
      <ControlDropdown
        icon="search"
        label="Search"
        onSelect={setSearchScope}
        options={["Hybrid", "Semantic", "Keyword"]}
        value={searchScope}
      />
      <ControlDropdown
        icon="sparkles"
        label="Model"
        onSelect={(name) => {
          const next = demoModels.find((option) => option.name === name);

          if (next) {
            setModelId(next.id);
          }
        }}
        options={demoModels.map((option) => option.name)}
        value={model.name}
      />

      <button
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[10px] font-medium text-muted transition-colors hover:bg-surface-subtle hover:text-foreground"
        onClick={onOpenModePicker}
        type="button"
      >
        <Icon name={mode.icon} size={12} />
        {mode.label}
        <Icon name="chevronDown" size={11} />
      </button>

      {mode.controls.map((control) => (
        <ControlDropdown
          key={control.id}
          icon="filter"
          label={control.label}
          onSelect={(value) =>
            setModeValues((current) => ({ ...current, [control.id]: value }))
          }
          options={control.options}
          value={modeValues[control.id] ?? control.defaultValue}
        />
      ))}
    </div>
  );
}

function ControlDropdown({
  icon,
  label,
  value,
  options,
  onSelect,
}: {
  icon: IconName;
  label: string;
  value: string;
  options: string[];
  onSelect: (value: string) => void;
}) {
  return (
    <Dropdown
      trigger={
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1 text-[10px] font-medium text-muted transition-colors hover:bg-surface-subtle hover:text-foreground">
          <Icon name={icon} size={12} />
          <span className="text-subtle">{label}</span>
          <span className="max-w-28 truncate text-foreground">{value}</span>
          <Icon name="chevronDown" size={11} />
        </span>
      }
    >
      <DropdownLabel>{label}</DropdownLabel>
      {options.map((option) => (
        <DropdownItem key={option} onClick={() => onSelect(option)}>
          <span className="min-w-0 flex-1 truncate">{option}</span>
          {option === value ? (
            <Icon className="text-accent" name="check" size={13} />
          ) : null}
        </DropdownItem>
      ))}
    </Dropdown>
  );
}
