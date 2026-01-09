/**
 * Skip to main content link for keyboard navigation.
 * Visible only when focused.
 */
export function SkipLink() {
  return (
    <>
      <a
        href="#main-content"
        class="skip-link"
        data-testid="skip-link"
      >
        Skip to main content
      </a>

      <style>{`
        .skip-link {
          position: fixed;
          top: -100%;
          left: 50%;
          transform: translateX(-50%);
          z-index: 9999;
          padding: var(--space-3) var(--space-5);
          background: var(--color-accent);
          color: white;
          font-size: 14px;
          font-weight: 500;
          border-radius: var(--radius-md);
          text-decoration: none;
          transition: top var(--transition-fast);
        }

        .skip-link:focus {
          top: var(--space-4);
          outline: 2px solid white;
          outline-offset: 2px;
        }
      `}</style>
    </>
  );
}
