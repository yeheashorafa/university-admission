"use client";

import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

// Open modals, innermost last. Only the innermost one reacts to Escape.
const openModals: symbol[] = [];

function getFocusable(root: HTMLElement) {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => !element.hasAttribute("disabled") && element.getAttribute("aria-hidden") !== "true"
  );
}

type ModalProps = {
  onClose: () => void;
  children: ReactNode;
  /** Classes for the full-screen overlay. */
  overlayClassName?: string;
  /** Classes for the dialog panel. */
  className?: string;
  /** Id of the element that labels the dialog. */
  labelledBy?: string;
  /** Close when the dark overlay itself is pressed. */
  closeOnOverlayClick?: boolean;
};

/**
 * Shared modal shell: Escape closes it, Tab is kept inside it, and focus returns to the
 * element that opened it when it closes.
 */
export function Modal({
  onClose,
  children,
  overlayClassName = "fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4",
  className,
  labelledBy,
  closeOnOverlayClick = false,
}: ModalProps) {
  const panelRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const id = Symbol("modal");
    openModals.push(id);
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const panel = panelRef.current;

    if (panel && !panel.contains(document.activeElement)) {
      (getFocusable(panel)[0] ?? panel).focus();
    }

    function handleDocumentKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented && openModals[openModals.length - 1] === id) {
        event.preventDefault();
        onCloseRef.current();
      }
    }

    document.addEventListener("keydown", handleDocumentKeyDown);

    return () => {
      document.removeEventListener("keydown", handleDocumentKeyDown);
      openModals.splice(openModals.indexOf(id), 1);
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "Tab" || event.defaultPrevented || !panelRef.current) return;

    const focusable = getFocusable(panelRef.current);
    if (focusable.length === 0) {
      event.preventDefault();
      panelRef.current.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (event.shiftKey && (active === first || !panelRef.current.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !panelRef.current.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <div
      className={overlayClassName}
      onMouseDown={
        closeOnOverlayClick
          ? (event) => {
              if (event.target === event.currentTarget) onCloseRef.current();
            }
          : undefined
      }
    >
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={className}
      >
        {children}
      </section>
    </div>
  );
}
