"use client";

import { useEffect, useState } from "react";
import { apiFetch, errorText } from "@/lib/client-api";
import type { HitungResponse, SensitivitasResponse } from "@/lib/spk-api-types";

export interface SpkState<T> {
  data: T | null;
  error: { message: string; details: string[] } | null;
  loading: boolean;
}

/**
 * Memanggil POST /api/spk/hitung. `bobot` opsional (simulasi; dinormalisasi server, tidak disimpan).
 * `debounceMs` meredam permintaan saat slider digeser. Respons lama yang datang terlambat diabaikan.
 */
export function useSpkHitung(bobot?: Record<string, number> | null, debounceMs = 0): SpkState<HitungResponse> {
  const [state, setState] = useState<SpkState<HitungResponse>>({ data: null, error: null, loading: true });
  const key = bobot ? JSON.stringify(bobot) : "";

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      const body = key ? { bobot: JSON.parse(key) as Record<string, number>, normalisasi: true } : {};
      apiFetch<HitungResponse>("/api/spk/hitung", { method: "POST", json: body, signal: controller.signal })
        .then((data) => active && setState({ data, error: null, loading: false }))
        .catch((err) => {
          if (!active || controller.signal.aborted) return;
          setState((s) => ({ data: s.data, error: errorText(err), loading: false }));
        });
    }, debounceMs);
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [key, debounceMs]);

  return state;
}

/** Memanggil POST /api/spk/sensitivitas dengan δ default (±10%, ±20%). */
export function useSpkSensitivitas(enabled = true): SpkState<SensitivitasResponse> {
  const [state, setState] = useState<SpkState<SensitivitasResponse>>({ data: null, error: null, loading: enabled });

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    apiFetch<SensitivitasResponse>("/api/spk/sensitivitas", { method: "POST", json: {} })
      .then((data) => active && setState({ data, error: null, loading: false }))
      .catch((err) => active && setState({ data: null, error: errorText(err), loading: false }));
    return () => {
      active = false;
    };
  }, [enabled]);

  return state;
}
