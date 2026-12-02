"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Search } from "lucide-react";
import { filterChoices } from "@/lib/optionSearch";

export type SearchableSelectOption = {
  value: number;
  label: string;
  hint?: string;
  disabled?: boolean;
  reason?: string;
};

type Popover = {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  listMaxHeight: number;
};

const LIST_MAX = 360;
const SEARCH_HEIGHT = 92;

/**
 * Button + popover with a search box and a scrollable list showing every
 * option (no truncation). Disabled options stay visible with their reason.
 * Rendered in a portal so dialogs cannot clip it; opens upwards when there
 * is not enough room below. Keyboard: arrows, Home/End, Enter, Escape.
 */
export function SearchableSelect({
  label,
  placeholder,
  value,
  options,
  onChange,
  disabled,
  searchPlaceholder = "Search…",
}: {
  label: string;
  placeholder: string;
  value: number | null;
  options: SearchableSelectOption[];
  onChange: (value: number) => void;
  disabled?: boolean;
  searchPlaceholder?: string;
}) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const [popover, setPopover] = useState<Popover | null>(null);

  const selected = options.find((option) => option.value === value);
  const visible = useMemo(() => filterChoices(options, query), [options, query]);
  const enabledCount = options.filter((option) => !option.disabled).length;

  useLayoutEffect(() => {
    if (!open) {
      return;
    }
    // Positioned before paint on every open, so a stale value never shows.
    function place() {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const below = window.innerHeight - rect.bottom - 12;
      const above = rect.top - 12;
      const openUp = below < 220 && above > below;
      const room = (openUp ? above : below) - SEARCH_HEIGHT;
      setPopover({
        left: rect.left,
        width: Math.max(rect.width, 320),
        ...(openUp
          ? { bottom: window.innerHeight - rect.top + 4 }
          : { top: rect.bottom + 4 }),
        listMaxHeight: Math.max(120, Math.min(LIST_MAX, room)),
      });
    }
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  useEffect(() => {
    if (active < 0) return;
    listRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function close() {
    setOpen(false);
    setQuery("");
    setActive(-1);
    triggerRef.current?.focus();
  }

  function choose(option: SearchableSelectOption | undefined) {
    if (!option || option.disabled) return;
    onChange(option.value);
    close();
  }

  function move(step: 1 | -1, from = active) {
    if (visible.length === 0) return;
    let index = from;
    for (let i = 0; i < visible.length; i += 1) {
      index = (index + step + visible.length) % visible.length;
      if (!visible[index].disabled) {
        setActive(index);
        return;
      }
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      move(1, -1);
    } else if (event.key === "End") {
      event.preventDefault();
      move(-1, visible.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      choose(visible[active]);
    } else if (event.key === "Escape") {
      // Close only this list, not the surrounding dialog.
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }

  const listId = `${id}-list`;

  return (
    <div className="relative min-w-0">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={label}
        disabled={disabled}
        onClick={() => {
          setOpen((current) => !current);
          setQuery("");
          setActive(-1);
        }}
        className="inline-flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-border bg-white px-3 text-sm text-foreground transition-colors duration-200 hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span className={`truncate ${selected ? "" : "text-muted"}`} dir="auto">
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown
          aria-hidden
          className={`h-4 w-4 shrink-0 text-primary transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && popover
        ? createPortal(
            <div
              ref={popoverRef}
              style={{
                position: "fixed",
                left: popover.left,
                width: popover.width,
                top: popover.top,
                bottom: popover.bottom,
                zIndex: 80,
              }}
              className="rounded-xl border border-border bg-white shadow-[0_8px_30px_rgb(0,0,0,0.12)]"
            >
              <div className="border-b border-border p-2">
                <div className="relative">
                  <Search
                    aria-hidden
                    className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  />
                  <input
                    autoFocus
                    type="search"
                    role="combobox"
                    aria-expanded="true"
                    aria-controls={listId}
                    aria-autocomplete="list"
                    aria-activedescendant={
                      active >= 0 ? `${id}-opt-${active}` : undefined
                    }
                    aria-label={`Search ${label.toLowerCase()}`}
                    placeholder={searchPlaceholder}
                    dir="auto"
                    value={query}
                    onChange={(event) => {
                      setQuery(event.target.value);
                      setActive(-1);
                    }}
                    onKeyDown={onKeyDown}
                    className="h-10 w-full rounded-lg border border-border bg-white ps-9 pe-3 text-sm outline-none focus:border-primary"
                  />
                </div>
                <p className="mt-1.5 px-1 text-xs text-muted" aria-live="polite">
                  {query
                    ? `${visible.length} of ${options.length} grade types`
                    : `${options.length} grade types · ${enabledCount} available`}
                </p>
              </div>
              <ul
                ref={listRef}
                id={listId}
                role="listbox"
                aria-label={label}
                style={{ maxHeight: popover.listMaxHeight }}
                className="overflow-y-auto overscroll-contain py-1"
              >
                {visible.length === 0 ? (
                  <li className="px-3 py-6 text-center text-sm text-muted">
                    No grade type matches “{query}”.
                  </li>
                ) : (
                  visible.map((option, index) => (
                    <li
                      key={option.value}
                      id={`${id}-opt-${index}`}
                      data-index={index}
                      role="option"
                      aria-selected={option.value === value}
                      aria-disabled={option.disabled || undefined}
                      onMouseEnter={() => !option.disabled && setActive(index)}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => choose(option)}
                      className={`flex min-h-11 items-center justify-between gap-3 px-3 py-2 text-sm ${
                        option.disabled
                          ? "cursor-not-allowed text-muted"
                          : index === active
                            ? "cursor-pointer bg-primary-soft text-primary"
                            : "cursor-pointer text-foreground hover:bg-primary-soft"
                      }`}
                    >
                      <span className="min-w-0 break-words" dir="auto">
                        {option.label}
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 text-xs">
                        {option.hint ? (
                          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-stone-700">
                            {option.hint}
                          </span>
                        ) : null}
                        {option.reason ? (
                          <span className="text-muted">{option.reason}</span>
                        ) : null}
                      </span>
                    </li>
                  ))
                )}
              </ul>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
