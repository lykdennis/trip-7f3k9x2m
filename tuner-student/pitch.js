// YIN pitch detection, tuned for guitar/bass/ukulele (30-1200 Hz), sensitivity first.
(function (global) {
  'use strict';

  function yinPitch(buffer, sampleRate, options) {
    var opts = options || {};
    var minFreq = opts.minFreq || 30;
    var maxFreq = opts.maxFreq || 1200;
    var minRms = opts.minRms != null ? opts.minRms : 0.0025;
    var threshold = opts.threshold || 0.15;

    var i, j, tau;
    var rms = 0;
    for (i = 0; i < buffer.length; i++) rms += buffer[i] * buffer[i];
    rms = Math.sqrt(rms / buffer.length);
    if (rms < minRms) return { freq: -1, confidence: 0, rms: rms };

    // Downsample x2 (pair averaging = simple lowpass) to halve the work.
    var x = buffer, sr = sampleRate;
    if (sampleRate >= 32000) {
      var half = Math.floor(buffer.length / 2);
      x = new Float32Array(half);
      for (i = 0; i < half; i++) x[i] = (buffer[2 * i] + buffer[2 * i + 1]) * 0.5;
      sr = sampleRate / 2;
    }

    var W = Math.floor(x.length / 2);
    var tauMin = Math.max(2, Math.floor(sr / maxFreq));
    var tauMax = Math.min(W - 1, Math.ceil(sr / minFreq));
    if (tauMax <= tauMin) return { freq: -1, confidence: 0, rms: rms };

    // Difference function.
    var d = new Float32Array(tauMax + 1);
    for (tau = 1; tau <= tauMax; tau++) {
      var sum = 0;
      for (j = 0; j < W; j++) {
        var diff = x[j] - x[j + tau];
        sum += diff * diff;
      }
      d[tau] = sum;
    }

    // Cumulative mean normalized difference function.
    var cmndf = new Float32Array(tauMax + 1);
    cmndf[0] = 1;
    var running = 0;
    for (tau = 1; tau <= tauMax; tau++) {
      running += d[tau];
      cmndf[tau] = running > 0 ? d[tau] * tau / running : 1;
    }

    // First dip below threshold, then walk to its local minimum.
    var bestTau = -1;
    for (tau = tauMin; tau <= tauMax; tau++) {
      if (cmndf[tau] < threshold) {
        while (tau + 1 <= tauMax && cmndf[tau + 1] < cmndf[tau]) tau++;
        bestTau = tau;
        break;
      }
    }
    if (bestTau === -1) {
      // Fallback: global minimum, only if reasonably periodic.
      var minVal = Infinity;
      for (tau = tauMin; tau <= tauMax; tau++) {
        if (cmndf[tau] < minVal) { minVal = cmndf[tau]; bestTau = tau; }
      }
      if (minVal > 0.35) return { freq: -1, confidence: 1 - minVal, rms: rms };
    }

    // Parabolic interpolation for sub-sample accuracy.
    var refined = bestTau;
    if (bestTau > 1 && bestTau < tauMax) {
      var a = cmndf[bestTau - 1], b = cmndf[bestTau], c = cmndf[bestTau + 1];
      var denom = a - 2 * b + c;
      if (denom !== 0) refined = bestTau + 0.5 * (a - c) / denom;
    }

    return { freq: sr / refined, confidence: 1 - cmndf[bestTau], rms: rms };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { yinPitch: yinPitch };
  global.yinPitch = yinPitch;
})(typeof window !== 'undefined' ? window : globalThis);
