/**
 * ElevenLabs Conversational AI Controller for MandiPulse
 * Provides live voice pitch assistant with offline fallback via Web Speech Synthesis
 * 
 * @module elevenLabsAgent
 */

import {
  VOICE_PRESETS,
  buildSpokenSummary,
  speakRecommendation,
} from './voiceAndSms';
import { getElevenLabsConfig, ELEVENLABS_CLIENT_TOOLS } from '../data/pitchKnowledgeBase';
import type { Lang, HarvestLotInput, ActionType } from '../types/mandipulse';
import type {
  PitchTabId,
  PitchPresetId,
  PitchClientToolCommand,
} from '../types/pitchAndAdaption';

// ============================================================================
// Types
// ============================================================================

export interface ElevenLabsAgentOptions {
  /** Agent ID from VITE_ELEVENLABS_AGENT_ID or runtime config */
  agentId: string | null;
  /** Current language for voice output */
  lang: Lang;
  /** Current tab to switch to */
  activeTab: PitchTabId;
  /** Current lot input state */
  input: HarvestLotInput;
  /** Current action result from recommendation */
  action: ActionType | null;
  /** Callback when status changes */
  onStatusChange: (status: 'idle' | 'loading' | 'connected' | 'error' | 'fallback') => void;
  /** Callback when agent outputs text */
  onVoiceMessage: (message: string) => void;
  /** Callback when client tool command is executed */
  onClientTool: (command: PitchClientToolCommand) => void;
  /** Callback for errors */
  onError: (error: Error) => void;
}

export interface ElevenLabsAgent {
  /** Current agent status */
  status: 'idle' | 'loading' | 'connected' | 'error' | 'fallback';
  /** Load the ElevenLabs Convai widget script */
  loadWidget: () => Promise<void>;
  /** Send a message to the agent */
  sendMessage: (message: string) => Promise<void>;
  /** Execute a client tool for UI state change */
  executeClientTool: (command: PitchClientToolCommand) => void;
  /** Start the agent session */
  start: () => Promise<void>;
  /** End the agent session */
  stop: () => void;
  /** Fallback to browser TTS */
  useFallbackVoice: (message: string, lang: Lang) => boolean;
}

// ============================================================================
// ElevenLabs Widget Types
// ============================================================================

interface ElevenLabsWidget {
  connect: () => void;
  disconnect: () => void;
  send_message: (text: string) => Promise<{ text: string }>;
  add_event_listener: (event: string, callback: (data: Record<string, unknown>) => void) => () => void;
  destroy: () => void;
}

declare global {
  interface Window {
    ElevenLabs?: {
      init: (config: { agentId: string; widgetContainerId: string }) => Promise<void>;
    };
    elevenlabsWidget?: ElevenLabsWidget;
  }
}

// ============================================================================
// ElevenLabs Controller Class
// ============================================================================

export class ElevenLabsAgentController implements ElevenLabsAgent {
  status: 'idle' | 'loading' | 'connected' | 'error' | 'fallback' = 'idle';

  private _options: ElevenLabsAgentOptions;
  private _widget: ElevenLabsWidget | null = null;
  private _scriptLoaded = false;
  private _unsubscribeListeners: (() => void)[] = [];

  constructor(options: ElevenLabsAgentOptions) {
    this._options = options;
  }

  /** Load the ElevenLabs Convai widget script dynamically */
  async loadWidget(): Promise<void> {
    if (this._scriptLoaded) {
      this.status = 'connected';
      return;
    }

    this.status = 'loading';
    this._options.onStatusChange('loading');

    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://elevenlabs.io/convai-widget/index.js';
      script.async = true;
      script.onload = () => {
        this._scriptLoaded = true;
        this.status = 'connected';
        this._options.onStatusChange('connected');
        resolve();
      };
      script.onerror = () => {
        this.status = 'error';
        this._options.onStatusChange('error');
        const err = new Error('Failed to load ElevenLabs widget script');
        this._options.onError(err);
        reject(err);
      };
      document.head.appendChild(script);
    });
  }

  /** Start the agent session */
  async start(): Promise<void> {
    const { agentId } = this._options;

    if (!agentId) {
      this.status = 'fallback';
      this._options.onStatusChange('fallback');
      return;
    }

    try {
      await this.loadWidget();
      
      // Create container for widget if not exists
      let container = document.getElementById('elevenlabs-widget-container');
      if (!container) {
        container = document.createElement('div');
        container.id = 'elevenlabs-widget-container';
        container.style.cssText = 'position: fixed; bottom: 80px; right: 24px; width: 360px; height: 480px; z-index: 9999;';
        document.body.appendChild(container);
      }

      // Initialize widget
      if (window.ElevenLabs) {
        await window.ElevenLabs.init({
          agentId,
          widgetContainerId: 'elevenlabs-widget-container',
        });

        // Set up event listeners for text output
        const unsubscribe = window.elevenlabsWidget?.add_event_listener('text_input', (data) => {
          this._options.onVoiceMessage(data.text as string);
        });
        if (unsubscribe) this._unsubscribeListeners.push(unsubscribe);

        const unsubscribeOutput = window.elevenlabsWidget?.add_event_listener('text_output', (data) => {
          const message = data.text as string;
          this._options.onVoiceMessage(message + '\n');
        });
        if (unsubscribeOutput) this._unsubscribeListeners.push(unsubscribeOutput);
      }

      this._widget = window.elevenlabsWidget || null;
      this._widget?.connect();
    } catch (error) {
      this.status = 'fallback';
      this._options.onStatusChange('fallback');
      const err = error instanceof Error ? error : new Error('Unknown error starting ElevenLabs agent');
      this._options.onError(err);
    }
  }

  /** Send a message to the agent */
  async sendMessage(message: string): Promise<void> {
    if (!this._widget) {
      // Fallback to browser TTS
      this.useFallbackVoice(message, this._options.lang);
      return;
    }

    try {
      const response = await this._widget.send_message(message);
      if (response?.text) {
        this._options.onVoiceMessage(response.text);
      }
    } catch {
      // Fallback on error
      this.useFallbackVoice(message, this._options.lang);
    }
  }

  /** Execute a client tool for UI state change */
  executeClientTool(command: PitchClientToolCommand): void {
    this._options.onClientTool(command);
  }

  /** End the agent session */
  stop(): void {
    this._widget?.disconnect();
    this._unsubscribeListeners.forEach((unsubscribe) => unsubscribe());
    this._unsubscribeListeners = [];
    this._widget = null;
    this.status = 'idle';
    this._options.onStatusChange('idle');
  }

  /** Fallback to browser TTS using Web Speech API */
  useFallbackVoice(message: string, lang: Lang): boolean {
    // Use speakRecommendation from voiceAndSms.ts which wraps Web Speech Synthesis
    // It handles language mapping and utterance setup correctly
    const success = speakRecommendation(message, lang);
    if (success) {
      this.status = 'fallback';
      this._options.onStatusChange('fallback');
    }
    return success;
  }
}

// ============================================================================
// Helper Functions
// ============================================================================

/** Create an ElevenLabs agent instance */
export function createElevenLabsAgent(options: ElevenLabsAgentOptions): ElevenLabsAgent {
  return new ElevenLabsAgentController(options);
}

/** Get client tool command by ID */
export function getClientToolById(id: string): PitchClientToolCommand | null {
  const tool = ELEVENLABS_CLIENT_TOOLS.find((t) => t.id === id);
  return tool?.command ?? null;
}

/** Map tab ID to client tool command */
export function tabToCommand(tab: PitchTabId): PitchClientToolCommand {
  return { type: 'switchTab', tab };
}

/** Map preset ID to client tool command */
export function presetToCommand(presetId: PitchPresetId): PitchClientToolCommand {
  return { type: 'applyPreset', presetId };
}

/** Toggle pre-cooling command generator */
export function togglePreCoolingCommand(enabled: boolean): PitchClientToolCommand {
  return { type: 'togglePreCooling', enabled };
}

/** Toggle weather shock command generator */
export function toggleWeatherShockCommand(enabled: boolean): PitchClientToolCommand {
  return { type: 'toggleWeatherShock', enabled };
}

/** Set language command generator */
export function setLangCommand(lang: Lang): PitchClientToolCommand {
  return { type: 'setLang', lang };
}

/** Trigger booking demo command */
export function triggerBookingDemoCommand(): PitchClientToolCommand {
  return { type: 'triggerBookingDemo' };
}

/** Handle client tool command dispatch */
export function handleClientTool(
  command: PitchClientToolCommand,
  options: {
    activeTab: PitchTabId;
    setActiveTab: (tab: PitchTabId) => void;
    input: HarvestLotInput;
    setInput: (patch: Partial<HarvestLotInput>) => void;
    triggerQuickConfirm: () => void;
  }
): void {
  switch (command.type) {
    case 'switchTab':
      options.setActiveTab(command.tab);
      break;
    case 'applyPreset':
      const preset = VOICE_PRESETS.find((p) => p.id === command.presetId);
      if (preset) {
        options.setInput({ ...options.input, ...preset.patch });
      }
      break;
    case 'togglePreCooling':
      options.setInput({ ...options.input, usePreCooling: command.enabled });
      break;
    case 'toggleWeatherShock':
      options.setInput({ ...options.input, weatherShockExpected: command.enabled });
      break;
    case 'setLang':
      // Language is handled at app level via setLang function
      // The preset's language will be synced via the input
      break;
    case 'triggerBookingDemo':
      options.triggerQuickConfirm();
      break;
    default:
      const _exhaustiveCheck: never = command;
      console.warn('Unhandled client tool command:', _exhaustiveCheck);
  }
}

// ============================================================================
// React Hook (optional, can be extracted to hooks directory)
// ============================================================================

import { useState, useCallback, useRef } from 'react';

const ElevenLabsAgentStatus = {
  idle: 'idle' as const,
  loading: 'loading' as const,
  connected: 'connected' as const,
  error: 'error' as const,
  fallback: 'fallback' as const,
};

export function useElevenLabsAgent(options: ElevenLabsAgentOptions): ElevenLabsAgent {
  const agentRef = useRef<ElevenLabsAgentController | null>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'connected' | 'error' | 'fallback'>('idle');

  // Create controller with status callback
  const wrappedOptions: ElevenLabsAgentOptions = {
    ...options,
    onStatusChange: (newStatus: 'idle' | 'loading' | 'connected' | 'error' | 'fallback') => {
      setStatus(newStatus);
      options.onStatusChange(newStatus);
    },
  };

  const start = useCallback(async () => {
    if (!agentRef.current) {
      agentRef.current = new ElevenLabsAgentController(wrappedOptions);
    }
    await agentRef.current.start();
    setStatus(agentRef.current.status);
  }, [wrappedOptions]);

  const stop = useCallback(() => {
    if (agentRef.current) {
      agentRef.current.stop();
      setStatus('idle');
    }
  }, []);

  const sendMessage = useCallback(async (message: string) => {
    if (agentRef.current) {
      await agentRef.current.sendMessage(message);
      setStatus(agentRef.current.status);
    }
  }, []);

  const executeClientTool = useCallback((command: PitchClientToolCommand) => {
    if (agentRef.current) {
      agentRef.current.executeClientTool(command);
    }
  }, []);

  const loadWidget = useCallback(async () => {
    if (agentRef.current) {
      await agentRef.current.loadWidget();
      setStatus(agentRef.current.status);
    }
  }, []);

  const useFallbackVoice = useCallback((message: string, lang: Lang): boolean => {
    if (agentRef.current) {
      return agentRef.current.useFallbackVoice(message, lang);
    }
    return false;
  }, []);

  return {
    status,
    start,
    stop,
    sendMessage,
    executeClientTool,
    loadWidget,
    useFallbackVoice,
  };
}

// ============================================================================
// Default Export
// ============================================================================

export default ElevenLabsAgentController;