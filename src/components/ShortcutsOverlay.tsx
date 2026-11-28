"use client";

import { Modal } from "./ui";

const KEYS: [string, string][] = [
  ["⌘K / Ctrl+K", "Open the command palette (jump to any publication, view or action)"],
  ["↑ / ↓", "Move through table rows"],
  ["Enter", "Open the focused row's drawer"],
  ["Esc", "Close a drawer, modal or Present Mode"],
  ["?", "Show this list"],
];

export function ShortcutsOverlay({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Keyboard shortcuts" onClose={onClose}>
      <dl className="space-y-2">
        {KEYS.map(([k, d]) => (
          <div key={k} className="flex items-baseline gap-3 text-[13px]"><dt className="num w-28 shrink-0 rounded border border-hairline bg-tint px-2 py-0.5 text-center text-[12px]">{k}</dt><dd className="text-ink2">{d}</dd></div>
        ))}
      </dl>
    </Modal>
  );
}
