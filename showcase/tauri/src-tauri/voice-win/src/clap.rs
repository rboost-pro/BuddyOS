// Local double-clap detector on 16 kHz mono PCM (zero extra mic streams, zero cloud audio, minimal CPU).
// Converges on the exact same downstream wake activation handler as "Hey Jarvis".
// Note: thresholds are configurable experimental parameters tuned for laptop/desktop mics.

use crate::RATE;

const FRAME_LEN: usize = (RATE as usize) / 100; // 10 ms @ 16 kHz = 160 samples
const FRAME_MS: u64 = 10;
const ECHO_REFRACTORY_MS: u64 = 100;
const MAX_DECAY_MS: u64 = 140;
const COOLDOWN_MS: u64 = 1500;

#[derive(Clone, Debug)]
pub struct ClapConfig {
    pub enabled: bool,
    /// 0.0 (least sensitive) .. 1.0 (most sensitive); default 0.5
    pub sensitivity: f64,
    pub min_ms: u64,
    pub max_ms: u64,
}

impl Default for ClapConfig {
    fn default() -> Self {
        Self { enabled: false, sensitivity: 0.5, min_ms: 150, max_ms: 700 }
    }
}

#[derive(Clone, Copy, PartialEq, Debug)]
enum ImpulseState {
    Quiet,
    InImpulse { start_ms: u64, peak: f32, high_zcr: bool },
}

pub struct ClapDetector {
    cfg: ClapConfig,
    buf: Vec<f32>,
    now_ms: u64,
    bg_rms: f32,
    imp: ImpulseState,
    first_clap_ms: Option<u64>,
    cooldown_until_ms: u64,
}

impl ClapDetector {
    pub fn new(cfg: ClapConfig) -> Self {
        Self {
            cfg,
            buf: Vec::with_capacity(FRAME_LEN * 2),
            now_ms: 0,
            bg_rms: 0.005,
            imp: ImpulseState::Quiet,
            first_clap_ms: None,
            cooldown_until_ms: 0,
        }
    }

    pub fn set_config(&mut self, cfg: ClapConfig) {
        self.cfg = cfg;
        if !self.cfg.enabled {
            self.reset();
        }
    }

    pub fn reset(&mut self) {
        self.buf.clear();
        self.imp = ImpulseState::Quiet;
        self.first_clap_ms = None;
    }

    /// Feeds 16 kHz mono samples. Returns `true` immediately when a valid double-clap occurs.
    pub fn feed(&mut self, samples: &[f32]) -> bool {
        if !self.cfg.enabled || samples.is_empty() {
            return false;
        }
        self.buf.extend_from_slice(samples);
        let mut triggered = false;
        while self.buf.len() >= FRAME_LEN {
            let frame: [f32; FRAME_LEN] = self.buf[..FRAME_LEN].try_into().unwrap();
            self.buf.drain(..FRAME_LEN);
            if self.process_frame(&frame) {
                triggered = true;
            }
        }
        triggered
    }

    fn process_frame(&mut self, frame: &[f32; FRAME_LEN]) -> bool {
        self.now_ms += FRAME_MS;
        let t = self.now_ms;

        if let Some(t1) = self.first_clap_ms {
            if t.saturating_sub(t1) > self.cfg.max_ms {
                self.first_clap_ms = None;
            }
        }

        let mut sum_sq = 0.0f32;
        let mut peak = 0.0f32;
        let mut zc = 0usize;
        let mut prev = frame[0];
        for &s in frame {
            sum_sq += s * s;
            let a = s.abs();
            if a > peak {
                peak = a;
            }
            if (s >= 0.0) != (prev >= 0.0) {
                zc += 1;
            }
            prev = s;
        }
        let rms = (sum_sq / FRAME_LEN as f32).sqrt();
        let zcr = zc as f32 / (FRAME_LEN - 1) as f32;
        let crest = peak / rms.max(1e-6);

        let sens = self.cfg.sensitivity.clamp(0.0, 1.0) as f32;
        // Sensitivity maps: low(0.0) -> peak>=0.32, ratio>=6.0; med(0.5) -> peak>=0.18, ratio>=4.5; high(1.0) -> peak>=0.10, ratio>=3.2
        let min_peak = 0.32 - sens * 0.22;
        let ratio = 6.0 - sens * 2.8;
        let min_zcr = 0.14f32;

        if t < self.cooldown_until_ms {
            self.bg_rms = (self.bg_rms * 0.98 + rms * 0.02).clamp(0.002, 0.25);
            return false;
        }

        match self.imp {
            ImpulseState::Quiet => {
                if peak >= min_peak && rms >= self.bg_rms * ratio && crest >= 1.5 {
                    self.imp = ImpulseState::InImpulse { start_ms: t, peak, high_zcr: zcr >= min_zcr };
                } else {
                    self.bg_rms = (self.bg_rms * 0.97 + rms * 0.03).clamp(0.002, 0.25);
                }
                false
            }
            ImpulseState::InImpulse { start_ms, peak: mut max_p, mut high_zcr } => {
                if peak > max_p {
                    max_p = peak;
                }
                if zcr >= min_zcr {
                    high_zcr = true;
                }
                let elapsed = t.saturating_sub(start_ms);
                if elapsed > MAX_DECAY_MS {
                    // Sustained sound (speech, music, applause): reject.
                    self.imp = ImpulseState::Quiet;
                    return false;
                }
                // Valid decay back toward floor
                if peak < max_p * 0.35 || rms < self.bg_rms * 2.2 {
                    self.imp = ImpulseState::Quiet;
                    if !high_zcr {
                        return false; // Low-frequency thump/knock rejected
                    }
                    match self.first_clap_ms {
                        None => {
                            self.first_clap_ms = Some(start_ms);
                            false
                        }
                        Some(t1) => {
                            let gap = start_ms.saturating_sub(t1);
                            if gap < ECHO_REFRACTORY_MS {
                                false
                            } else if gap >= self.cfg.min_ms && gap <= self.cfg.max_ms {
                                // Valid second clap: fire immediately; cooldown prevents 3rd clap from invalidating or re-firing.
                                self.first_clap_ms = None;
                                self.cooldown_until_ms = t + COOLDOWN_MS;
                                true
                            } else {
                                self.first_clap_ms = Some(start_ms);
                                false
                            }
                        }
                    }
                } else {
                    self.imp = ImpulseState::InImpulse { start_ms, peak: max_p, high_zcr };
                    false
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn clap_burst(amp: f32) -> Vec<f32> {
        // 30 ms sharp broadband impulse (alternating high-freq energy + rapid exponential decay)
        let len = (RATE as usize * 30) / 1000;
        (0..len)
            .map(|i| {
                let env = (-((i as f32) / 90.0)).exp();
                let carrier = if i % 2 == 0 { 1.0 } else { -1.0 };
                amp * env * carrier
            })
            .collect()
    }

    fn silence(ms: usize) -> Vec<f32> {
        vec![0.001; (RATE as usize * ms) / 1000]
    }

    #[test]
    fn double_clap_triggers_immediately() {
        let mut d = ClapDetector::new(ClapConfig { enabled: true, ..Default::default() });
        assert!(!d.feed(&silence(200)));
        assert!(!d.feed(&clap_burst(0.6)));
        assert!(!d.feed(&silence(250)));
        assert!(d.feed(&[&clap_burst(0.6)[..], &silence(40)[..]].concat()), "second clap activates immediately");
    }

    #[test]
    fn third_clap_does_not_invalidate_or_double_trigger() {
        let mut d = ClapDetector::new(ClapConfig { enabled: true, ..Default::default() });
        assert!(!d.feed(&clap_burst(0.6)));
        assert!(!d.feed(&silence(220)));
        assert!(d.feed(&[&clap_burst(0.6)[..], &silence(40)[..]].concat()), "fires on 2nd clap");
        assert!(!d.feed(&silence(200)));
        assert!(!d.feed(&[&clap_burst(0.6)[..], &silence(40)[..]].concat()), "3rd clap ignored during cooldown");
    }

    #[test]
    fn single_clap_does_not_trigger() {
        let mut d = ClapDetector::new(ClapConfig { enabled: true, ..Default::default() });
        assert!(!d.feed(&clap_burst(0.7)));
        assert!(!d.feed(&silence(900)));
    }

    #[test]
    fn sustained_speech_or_music_is_rejected() {
        let mut d = ClapDetector::new(ClapConfig { enabled: true, ..Default::default() });
        // 300 ms sustained 1 kHz tone
        let tone: Vec<f32> = (0..(RATE as usize * 300) / 1000).map(|i| 0.5 * (2.0 * std::f32::consts::PI * 1000.0 * i as f32 / RATE as f32).sin()).collect();
        assert!(!d.feed(&tone));
        assert!(!d.feed(&silence(250)));
        assert!(!d.feed(&tone));
    }

    #[test]
    fn low_frequency_desk_thump_is_rejected() {
        let mut d = ClapDetector::new(ClapConfig { enabled: true, ..Default::default() });
        // 40 ms 60 Hz low-frequency thump
        let thump = |n: usize| -> Vec<f32> {
            (0..n).map(|i| 0.7 * (2.0 * std::f32::consts::PI * 60.0 * i as f32 / RATE as f32).sin() * (-((i as f32) / 160.0)).exp()).collect()
        };
        assert!(!d.feed(&thump(640)));
        assert!(!d.feed(&silence(250)));
        assert!(!d.feed(&thump(640)));
        assert!(!d.feed(&silence(50)));
    }

    #[test]
    fn claps_outside_interval_do_not_trigger() {
        let mut d = ClapDetector::new(ClapConfig { enabled: true, ..Default::default() });
        // Too far apart (900 ms > max_ms 700 ms)
        assert!(!d.feed(&clap_burst(0.6)));
        assert!(!d.feed(&silence(900)));
        assert!(!d.feed(&[&clap_burst(0.6)[..], &silence(40)[..]].concat()));
    }

    #[test]
    fn keyboard_typing_and_steady_noise_rejected() {
        let mut d = ClapDetector::new(ClapConfig { enabled: true, ..Default::default() });
        // Soft 10 ms key clicks below clap threshold
        let key_click: Vec<f32> = (0..160).map(|i| 0.06 * if i % 2 == 0 { 1.0 } else { -1.0 }).collect();
        for _ in 0..8 {
            assert!(!d.feed(&key_click));
            assert!(!d.feed(&silence(180)));
        }
        // Steady background fan noise
        let noise: Vec<f32> = (0..4800).map(|i| 0.04 * ((i as f32 * 0.37).sin())).collect();
        assert!(!d.feed(&noise));
    }

    #[test]
    fn applause_burst_rejected_by_decay_gate() {
        let mut d = ClapDetector::new(ClapConfig { enabled: true, ..Default::default() });
        // Continuous 300 ms multi-person applause (never decays within 140 ms)
        let applause: Vec<f32> = (0..(RATE as usize * 300) / 1000).map(|i| 0.45 * if i % 2 == 0 { 1.0 } else { -1.0 }).collect();
        assert!(!d.feed(&applause));
    }

    #[test]
    fn repeated_double_claps_after_cooldown_trigger() {
        let mut d = ClapDetector::new(ClapConfig { enabled: true, ..Default::default() });
        assert!(!d.feed(&clap_burst(0.6)));
        assert!(!d.feed(&silence(220)));
        assert!(d.feed(&[&clap_burst(0.6)[..], &silence(40)[..]].concat()));
        // Wait past 1500 ms cooldown
        assert!(!d.feed(&silence(1600)));
        assert!(!d.feed(&clap_burst(0.6)));
        assert!(!d.feed(&silence(220)));
        assert!(d.feed(&[&clap_burst(0.6)[..], &silence(40)[..]].concat()));
    }
}
