import {
  Component,
  createRef,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import styles from './ViewTransition.module.css';

export type TransitionKind =
  | 'fade-slide'
  | 'slide-left'
  | 'slide-right'
  | 'zoom-in'
  | 'zoom-out'
  | 'ceremony';

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function usePresence(
  present: boolean,
  exitDurationMs = 240
): { shouldRender: boolean; stage: 'enter' | 'exit' } {
  const [shouldRender, setShouldRender] = useState(present);

  useEffect(() => {
    if (present) {
      setShouldRender(true);
      return;
    }
    if (!shouldRender) return;
    if (prefersReducedMotion() || exitDurationMs <= 0) {
      setShouldRender(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setShouldRender(false);
    }, exitDurationMs);
    return () => window.clearTimeout(timer);
  }, [present, shouldRender, exitDurationMs]);

  return {
    shouldRender: present || shouldRender,
    stage: present ? 'enter' : 'exit',
  };
}

interface CollapsePresenceProps {
  show: boolean;
  durationMs?: number;
  className?: string;
  children?: ReactNode;
}

export function CollapsePresence({
  show,
  durationMs = 230,
  className,
  children,
}: CollapsePresenceProps) {
  const { shouldRender, stage } = usePresence(show, durationMs);
  const lastChildrenRef = useRef<ReactNode>(children);
  if (show && children !== null && children !== undefined && children !== false) {
    lastChildrenRef.current = children;
  }

  if (!shouldRender) return null;

  const content = show ? children : lastChildrenRef.current;
  if (content === null || content === undefined || content === false) return null;

  return (
    <div
      className={`${stage === 'enter' ? styles.collapseEnter : styles.collapseExit} ${className ?? ''}`}
      aria-hidden={stage === 'exit' ? true : undefined}
    >
      {content}
    </div>
  );
}

const ENTER_CLASS: Record<TransitionKind, string> = {
  'fade-slide': styles.enterFadeSlide,
  'slide-left': styles.enterSlideLeft,
  'slide-right': styles.enterSlideRight,
  'zoom-in': styles.enterZoomIn,
  'zoom-out': styles.enterZoomOut,
  ceremony: styles.enterCeremony,
};

const EXIT_CLASS: Record<TransitionKind, string> = {
  'fade-slide': styles.exitFadeSlide,
  'slide-left': styles.exitSlideLeft,
  'slide-right': styles.exitSlideRight,
  'zoom-in': styles.exitZoomIn,
  'zoom-out': styles.exitZoomOut,
  ceremony: styles.exitCeremony,
};

interface ViewTransitionProps {
  transitionKey: string;
  kind?: TransitionKind;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

interface TransitionSnapshot {
  clone: HTMLElement;
  kind: TransitionKind;
}

export class ViewTransition extends Component<ViewTransitionProps> {
  private activeRef = createRef<HTMLDivElement>();
  private exitHostRef = createRef<HTMLDivElement>();
  private exitTimer: number | null = null;

  getSnapshotBeforeUpdate(prevProps: ViewTransitionProps): TransitionSnapshot | null {
    if (prevProps.transitionKey === this.props.transitionKey) {
      return null;
    }
    if (prefersReducedMotion()) {
      return null;
    }
    const node = this.activeRef.current;
    if (!node) return null;

    const clone = node.cloneNode(true) as HTMLElement;
    clone.removeAttribute('id');
    clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('button, input, select, textarea, a').forEach((el) => {
      el.setAttribute('tabindex', '-1');
    });

    const origCanvases = node.querySelectorAll('canvas');
    const cloneCanvases = clone.querySelectorAll('canvas');
    origCanvases.forEach((origCanvas, idx) => {
      const targetCanvas = cloneCanvases[idx];
      if (!targetCanvas) return;
      targetCanvas.width = origCanvas.width;
      targetCanvas.height = origCanvas.height;
      try {
        const ctx = targetCanvas.getContext('2d');
        if (ctx && origCanvas.width > 0 && origCanvas.height > 0) {
          ctx.drawImage(origCanvas, 0, 0);
        }
      } catch {
        // Canvas context may be unavailable in jsdom or non-2d contexts
      }
    });

    return {
      clone,
      kind: this.props.kind ?? 'fade-slide',
    };
  }

  componentDidUpdate(
    _prevProps: ViewTransitionProps,
    _prevState: unknown,
    snapshot: TransitionSnapshot | null
  ) {
    if (!snapshot || !this.exitHostRef.current) return;

    if (this.exitTimer !== null) {
      window.clearTimeout(this.exitTimer);
      this.exitTimer = null;
    }

    const host = this.exitHostRef.current;
    host.replaceChildren();
    snapshot.clone.className = `${styles.exitClone} ${EXIT_CLASS[snapshot.kind]}`;
    host.appendChild(snapshot.clone);

    this.exitTimer = window.setTimeout(() => {
      this.exitHostRef.current?.replaceChildren();
      this.exitTimer = null;
    }, 290);
  }

  componentWillUnmount() {
    if (this.exitTimer !== null) {
      window.clearTimeout(this.exitTimer);
      this.exitTimer = null;
    }
  }

  render() {
    const { transitionKey, kind = 'fade-slide', className, style, children } = this.props;
    return (
      <div className={`${styles.stage} ${className ?? ''}`} style={style}>
        <div ref={this.exitHostRef} className={styles.exitHost} aria-hidden="true" />
        <div
          key={transitionKey}
          ref={this.activeRef}
          className={`${styles.activeLayer} ${ENTER_CLASS[kind]}`}
        >
          {children}
        </div>
      </div>
    );
  }
}
