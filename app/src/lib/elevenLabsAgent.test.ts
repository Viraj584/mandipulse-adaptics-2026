import { describe, expect, it, vi } from 'vitest';
import {
  ELEVENLABS_CLIENT_TOOLS,
  QUICK_PITCH_BEATS,
  THREE_MINUTE_PITCH_BEATS,
} from '../data/pitchKnowledgeBase';
import type { HarvestLotInput } from '../types/mandipulse';
import {
  ElevenLabsAgentController,
  handleClientTool,
  presetToCommand,
  setLangCommand,
  tabToCommand,
  togglePreCoolingCommand,
  toggleWeatherShockCommand,
  triggerBookingDemoCommand,
} from './elevenLabsAgent';

const SAMPLE_INPUT: HarvestLotInput = {
  cropId: 'tomato',
  qtyKg: 1000,
  maturity: 1,
  originHub: 'nashik',
  ambientTempC: 36,
  humidityPct: 70,
  waitBeforeDispatchHours: 6,
  usePreCooling: false,
  useSharedTruckPool: true,
  weatherShockExpected: false,
  holdHours: 48,
};

describe('pitchKnowledgeBase & elevenLabsAgent', () => {
  it('defines complete pitch beats and client tools', () => {
    expect(QUICK_PITCH_BEATS.length).toBeGreaterThanOrEqual(4);
    expect(THREE_MINUTE_PITCH_BEATS.length).toBeGreaterThanOrEqual(4);
    expect(ELEVENLABS_CLIENT_TOOLS.length).toBeGreaterThanOrEqual(5);
  });

  it('dispatches all client tool commands cleanly', () => {
    const setActiveTab = vi.fn();
    const setInput = vi.fn();
    const triggerQuickConfirm = vi.fn();

    const opts = {
      activeTab: 'harvest' as const,
      setActiveTab,
      input: SAMPLE_INPUT,
      setInput,
      triggerQuickConfirm,
    };

    handleClientTool(tabToCommand('mandis'), opts);
    expect(setActiveTab).toHaveBeenCalledWith('mandis');

    handleClientTool(togglePreCoolingCommand(true), opts);
    expect(setInput).toHaveBeenCalledWith(expect.objectContaining({ usePreCooling: true }));

    handleClientTool(toggleWeatherShockCommand(true), opts);
    expect(setInput).toHaveBeenCalledWith(expect.objectContaining({ weatherShockExpected: true }));

    handleClientTool(presetToCommand('mr-nashik-tomato'), opts);
    expect(setInput).toHaveBeenCalledWith(expect.objectContaining({ cropId: 'tomato', qtyKg: 1000 }));

    handleClientTool(setLangCommand('mr'), opts);
    handleClientTool(triggerBookingDemoCommand(), opts);
    expect(triggerQuickConfirm).toHaveBeenCalledTimes(1);
  });

  it('falls back cleanly when browser speech synthesis is absent in Node', () => {
    const onStatusChange = vi.fn();
    const onVoiceMessage = vi.fn();
    const onClientTool = vi.fn();
    const onError = vi.fn();

    const ctrl = new ElevenLabsAgentController({
      agentId: null,
      lang: 'mr',
      activeTab: 'harvest',
      input: SAMPLE_INPUT,
      action: 'POOL_TRUCK',
      onStatusChange,
      onVoiceMessage,
      onClientTool,
      onError,
    });

    const spoke = ctrl.useFallbackVoice('Test advice', 'mr');
    expect(typeof spoke).toBe('boolean');
  });
});
