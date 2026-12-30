import { ArkCommand } from './ArkTypes';

export class ArkControllerStore {
  private scrollers: Map<string, Scroller> = new Map<string, Scroller>();
  private listScrollers: Map<string, ListScroller> = new Map<string, ListScroller>();
  private textInputs: Map<string, TextInputController> = new Map<string, TextInputController>();
  private textAreas: Map<string, TextAreaController> = new Map<string, TextAreaController>();
  private searches: Map<string, SearchController> = new Map<string, SearchController>();
  private tabsControllers: Map<string, TabsController> = new Map<string, TabsController>();
  private swiperControllers: Map<string, SwiperController> = new Map<string, SwiperController>();
  private focusState: Map<string, boolean> = new Map<string, boolean>();
  private lastCommandSeq: number = 0;

  public getScroller(nodeId: string): Scroller {
    const existing = this.scrollers.get(nodeId);
    if (existing !== undefined) {
      return existing;
    }
    const created = new Scroller();
    this.scrollers.set(nodeId, created);
    return created;
  }

  public getListScroller(nodeId: string): ListScroller {
    const existing = this.listScrollers.get(nodeId);
    if (existing !== undefined) {
      return existing;
    }
    const created = new ListScroller();
    this.listScrollers.set(nodeId, created);
    return created;
  }

  public getTextInputController(nodeId: string): TextInputController {
    const existing = this.textInputs.get(nodeId);
    if (existing !== undefined) {
      return existing;
    }
    const created = new TextInputController();
    this.textInputs.set(nodeId, created);
    return created;
  }

  public getTextAreaController(nodeId: string): TextAreaController {
    const existing = this.textAreas.get(nodeId);
    if (existing !== undefined) {
      return existing;
    }
    const created = new TextAreaController();
    this.textAreas.set(nodeId, created);
    return created;
  }

  public getSearchController(nodeId: string): SearchController {
    const existing = this.searches.get(nodeId);
    if (existing !== undefined) {
      return existing;
    }
    const created = new SearchController();
    this.searches.set(nodeId, created);
    return created;
  }

  public getTabsController(nodeId: string): TabsController {
    const existing = this.tabsControllers.get(nodeId);
    if (existing !== undefined) {
      return existing;
    }
    const created = new TabsController();
    this.tabsControllers.set(nodeId, created);
    return created;
  }

  public getSwiperController(nodeId: string): SwiperController {
    const existing = this.swiperControllers.get(nodeId);
    if (existing !== undefined) {
      return existing;
    }
    const created = new SwiperController();
    this.swiperControllers.set(nodeId, created);
    return created;
  }

  public setFocused(nodeId: string, focused: boolean): void {
    this.focusState.set(nodeId, focused);
  }

  public isFocused(nodeId: string): boolean {
    return this.focusState.get(nodeId) === true;
  }

  public prune(activeIds: Set<string>): void {
    this.scrollers.forEach((_val: Scroller, key: string) => {
      if (!activeIds.has(key)) this.scrollers.delete(key);
    });
    this.listScrollers.forEach((_val: ListScroller, key: string) => {
      if (!activeIds.has(key)) this.listScrollers.delete(key);
    });
    this.textInputs.forEach((_val: TextInputController, key: string) => {
      if (!activeIds.has(key)) this.textInputs.delete(key);
    });
    this.textAreas.forEach((_val: TextAreaController, key: string) => {
      if (!activeIds.has(key)) this.textAreas.delete(key);
    });
    this.searches.forEach((_val: SearchController, key: string) => {
      if (!activeIds.has(key)) this.searches.delete(key);
    });
    this.tabsControllers.forEach((_val: TabsController, key: string) => {
      if (!activeIds.has(key)) this.tabsControllers.delete(key);
    });
    this.swiperControllers.forEach((_val: SwiperController, key: string) => {
      if (!activeIds.has(key)) this.swiperControllers.delete(key);
    });
    this.focusState.forEach((_val: boolean, key: string) => {
      if (!activeIds.has(key)) this.focusState.delete(key);
    });
  }

  public clear(): void {
    this.scrollers.clear();
    this.listScrollers.clear();
    this.textInputs.clear();
    this.textAreas.clear();
    this.searches.clear();
    this.tabsControllers.clear();
    this.swiperControllers.clear();
    this.focusState.clear();
  }

  public execute(
    cmd: ArkCommand,
    uiContext: UIContext,
    emit: (nodeId: string, event: string, value: Object) => void,
    resolvedFocusKey?: string
  ): void {
    if (cmd.seq <= this.lastCommandSeq) {
      return;
    }
    this.lastCommandSeq = cmd.seq;
    const nodeId = cmd.nodeId;
    const method = cmd.method;
    const focusKey =
      resolvedFocusKey !== undefined && resolvedFocusKey.length > 0
        ? resolvedFocusKey
        : 'ark_' + nodeId;

    if (method === 'focus') {
      try {
        uiContext.getFocusController().requestFocus(focusKey);
      } catch (_error) {
        // Ignore if node is detached.
      }
      return;
    }

    if (method === 'blur') {
      const ti = this.textInputs.get(nodeId);
      if (ti !== undefined) ti.stopEditing();
      const ta = this.textAreas.get(nodeId);
      if (ta !== undefined) ta.stopEditing();
      const sc = this.searches.get(nodeId);
      if (sc !== undefined) sc.stopEditing();
      try {
        uiContext.getFocusController().clearFocus();
      } catch (_error) {
        // Ignore focus clear failures.
      }
      return;
    }

    if (method === 'caretPosition') {
      const pos = cmd.position !== undefined ? Math.max(0, Math.trunc(cmd.position)) : 0;
      const ti = this.textInputs.get(nodeId);
      if (ti !== undefined) ti.caretPosition(pos);
      const ta = this.textAreas.get(nodeId);
      if (ta !== undefined) ta.caretPosition(pos);
      const sc = this.searches.get(nodeId);
      if (sc !== undefined) sc.caretPosition(pos);
      return;
    }

    if (method === 'clear') {
      const ti = this.textInputs.get(nodeId);
      if (ti !== undefined) {
        try {
          ti.deleteText();
        } catch (_error) {
          // Controlled JS onChange('') will also clear text.
        }
      }
      const ta = this.textAreas.get(nodeId);
      if (ta !== undefined) {
        try {
          ta.deleteText();
        } catch (_error) {
          // Controlled JS onChange('') will also clear text.
        }
      }
      const sc = this.searches.get(nodeId);
      if (sc !== undefined) {
        try {
          sc.deleteText();
        } catch (_error) {
          // Controlled JS onChange('') will also clear text.
        }
      }
      return;
    }

    if (method === 'setSelection') {
      const start = cmd.start !== undefined ? Math.max(0, Math.trunc(cmd.start)) : 0;
      const end = cmd.end !== undefined ? Math.max(start, Math.trunc(cmd.end)) : start;
      const opts: SelectionOptions = { menuPolicy: MenuPolicy.DEFAULT };
      const ti = this.textInputs.get(nodeId);
      if (ti !== undefined) {
        try {
          uiContext.getFocusController().requestFocus(focusKey);
        } catch (_error) {
          // Focus may already be held.
        }
        ti.setTextSelection(start, end, opts);
      }
      const ta = this.textAreas.get(nodeId);
      if (ta !== undefined) {
        try {
          uiContext.getFocusController().requestFocus(focusKey);
        } catch (_error) {
          // Focus may already be held.
        }
        ta.setTextSelection(start, end, opts);
      }
      const sc = this.searches.get(nodeId);
      if (sc !== undefined) {
        try {
          uiContext.getFocusController().requestFocus(focusKey);
        } catch (_error) {
          // Focus may already be held.
        }
        sc.setTextSelection(start, end, opts);
      }
      return;
    }

    if (method === 'changeIndex') {
      const idx = cmd.index !== undefined ? Math.max(0, Math.trunc(cmd.index)) : 0;
      const tabs = this.tabsControllers.get(nodeId);
      if (tabs !== undefined) {
        tabs.changeIndex(idx);
        return;
      }
      const swiper = this.swiperControllers.get(nodeId);
      if (swiper !== undefined) {
        swiper.changeIndex(idx, cmd.animated !== false);
      }
      return;
    }

    if (method === 'showNext') {
      const swiper = this.swiperControllers.get(nodeId);
      if (swiper !== undefined) {
        swiper.showNext();
      }
      return;
    }

    if (method === 'showPrevious') {
      const swiper = this.swiperControllers.get(nodeId);
      if (swiper !== undefined) {
        swiper.showPrevious();
      }
      return;
    }

    if (method === 'scrollTo') {
      const x = cmd.x !== undefined ? cmd.x : 0;
      const y = cmd.y !== undefined ? cmd.y : 0;
      const animated = cmd.animated === true;
      const opts: ScrollOptions = { xOffset: x, yOffset: y, animation: animated };
      const scroller = this.scrollers.get(nodeId);
      if (scroller !== undefined) {
        scroller.scrollTo(opts);
        return;
      }
      const listScroller = this.listScrollers.get(nodeId);
      if (listScroller !== undefined) {
        listScroller.scrollTo(opts);
      }
      return;
    }

    if (method === 'scrollBy') {
      const dx = cmd.dx !== undefined ? cmd.dx : 0;
      const dy = cmd.dy !== undefined ? cmd.dy : 0;
      const scroller = this.scrollers.get(nodeId);
      if (scroller !== undefined) {
        scroller.scrollBy(dx, dy);
        return;
      }
      const listScroller = this.listScrollers.get(nodeId);
      if (listScroller !== undefined) {
        listScroller.scrollBy(dx, dy);
      }
      return;
    }

    if (method === 'scrollEdge') {
      let edge: Edge = Edge.Top;
      if (cmd.edge === 'bottom') edge = Edge.Bottom;
      else if (cmd.edge === 'start') edge = Edge.Start;
      else if (cmd.edge === 'end') edge = Edge.End;
      const scroller = this.scrollers.get(nodeId);
      if (scroller !== undefined) {
        scroller.scrollEdge(edge);
        return;
      }
      const listScroller = this.listScrollers.get(nodeId);
      if (listScroller !== undefined) {
        listScroller.scrollEdge(edge);
      }
      return;
    }

    if (method === 'scrollToIndex') {
      const idx = cmd.index !== undefined ? Math.max(0, Math.trunc(cmd.index)) : 0;
      const smooth = cmd.animated === true;
      let scrollAlign: ScrollAlign = ScrollAlign.START;
      if (cmd.align === 'center') scrollAlign = ScrollAlign.CENTER;
      else if (cmd.align === 'end') scrollAlign = ScrollAlign.END;
      else if (cmd.align === 'auto') scrollAlign = ScrollAlign.AUTO;
      const listScroller = this.listScrollers.get(nodeId);
      if (listScroller !== undefined) {
        listScroller.scrollToIndex(idx, smooth, scrollAlign);
      }
    }
  }
}
