import { create } from 'zustand';
import type { Line } from '../data/ids';
import { useGameStore } from './gameStore';

interface Conversation {
  lines: Line[];
  /** With an offer, the last line ends in Accept or Not now instead of Continue. */
  onAccept?: () => void;
  /** Runs after the last line. Not used when an offer is declined. */
  onDone?: () => void;
}

interface DialogueState {
  conversation: Conversation | null;
  index: number;
  open: (conversation: Conversation) => void;
  /** Next line, or the end of the conversation. On an offer this means accept. */
  advance: () => void;
  decline: () => void;
}

export const useDialogueStore = create<DialogueState>((set, get) => {
  const close = (after?: () => void) => {
    set({ conversation: null, index: 0 });
    // Back to play first, so `after` may open the next screen.
    useGameStore.getState().setPhase('playing');
    after?.();
  };
  return {
    conversation: null,
    index: 0,
    open: (conversation) => {
      set({ conversation, index: 0 });
      useGameStore.getState().setPhase('dialogue');
    },
    advance: () => {
      const { conversation, index } = get();
      if (!conversation) return;
      if (index < conversation.lines.length - 1) set({ index: index + 1 });
      else close(conversation.onAccept ?? conversation.onDone);
    },
    decline: () => close(),
  };
});
