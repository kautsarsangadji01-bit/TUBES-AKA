/**
 * Normalisasi dan pembersihan nilai `listed_time` serta record lowongan kerja
 * dari dataset LinkedIn Job Postings 2023-2024.
 *
 * Mendukung berbagai format input `listed_time`:
 * - Epoch milliseconds (angka atau string float, mis. "1713397508000.0")
 * - Epoch seconds (angka 10 digit, mis. 1713397508)
 * - Epoch microseconds/nanoseconds (otomatis diskalakan ke ms)
 * - String tanggal ISO / human-readable (mis. "2024-04-17T10:30:00Z", "2024-04-17")
 * - Nilai kosong, null, undefined, "NaN", atau format tidak valid
 */

const MIN_VALID_TIMESTAMP_MS = Date.UTC(2000, 0, 1);
const MAX_VALID_TIMESTAMP_MS = Date.UTC(2100, 0, 1);

/**
 * Mengonversi nilai mentah `listed_time` menjadi epoch milliseconds yang terstandar.
 * @param {string|number|null|undefined} rawValue
 * @returns {{
 *   valid: boolean,
 *   timestampMs: number|null,
 *   rawValue: string,
 *   format: string,
 *   formattedDate: string,
 *   relativeLabel: string
 * }}
 */
export function normalizeListedTime(rawValue) {
  const rawStr = rawValue === null || rawValue === undefined ? "" : String(rawValue).trim();

  if (
    rawStr === "" ||
    rawStr.toLowerCase() === "null" ||
    rawStr.toLowerCase() === "undefined" ||
    rawStr.toLowerCase() === "nan" ||
    rawStr === "-"
  ) {
    return {
      valid: false,
      timestampMs: null,
      rawValue: rawStr,
      format: "empty",
      formattedDate: "Waktu tidak tersedia",
      relativeLabel: "Tidak diketahui",
    };
  }

  let timestampMs = null;
  let format = "unknown";

  // 1. Cek apakah nilai berbentuk numerik (termasuk float string seperti "1713397508000.0")
  if (/^[+-]?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(rawStr)) {
    const num = Number(rawStr);
    if (Number.isFinite(num) && num > 0) {
      if (num < 1e11) {
        // Unix seconds (10 digit) -> konversi ke ms
        timestampMs = Math.round(num * 1000);
        format = "unix_seconds";
      } else if (num < 1e14) {
        // Unix milliseconds (13 digit)
        timestampMs = Math.round(num);
        format = rawStr.includes(".") ? "unix_ms_float" : "unix_ms";
      } else if (num < 1e17) {
        // Unix microseconds -> konversi ke ms
        timestampMs = Math.round(num / 1000);
        format = "unix_microseconds";
      } else {
        // Unix nanoseconds -> konversi ke ms
        timestampMs = Math.round(num / 1e6);
        format = "unix_nanoseconds";
      }
    }
  } else {
    // 2. Cek format tanggal string (ISO 8601, RFC 2822, dsb.)
    const parsed = Date.parse(rawStr);
    if (!Number.isNaN(parsed)) {
      timestampMs = parsed;
      format = "date_string";
    }
  }

  if (
    timestampMs === null ||
    !Number.isFinite(timestampMs) ||
    timestampMs < MIN_VALID_TIMESTAMP_MS ||
    timestampMs > MAX_VALID_TIMESTAMP_MS
  ) {
    return {
      valid: false,
      timestampMs: null,
      rawValue: rawStr,
      format: "invalid",
      formattedDate: "Format waktu tidak valid",
      relativeLabel: "Tidak valid",
    };
  }

  return {
    valid: true,
    timestampMs,
    rawValue: rawStr,
    format,
    formattedDate: formatTimestampId(timestampMs),
    relativeLabel: "",
  };
}

/**
 * Memformat epoch milliseconds ke tampilan tanggal lokal yang mudah dibaca.
 * @param {number} timestampMs
 * @returns {string}
 */
export function formatTimestampId(timestampMs) {
  const d = new Date(timestampMs);
  const year = d.getFullYear();
  const monthNames = [
    "Jan", "Feb", "Mar", "Apr", "Mei", "Jun",
    "Jul", "Agu", "Sep", "Okt", "Nov", "Des",
  ];
  const month = monthNames[d.getMonth()];
  const day = String(d.getDate()).padStart(2, "0");
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  const seconds = String(d.getSeconds()).padStart(2, "0");
  return `${day} ${month} ${year}, ${hours}:${minutes}:${seconds}`;
}

/**
 * Membersihkan seluruh record lowongan kerja dan mengembalikan ringkasan kualitas data.
 * @param {Array<Object>} rawRecords
 * @returns {{
 *   jobs: Array<Object>,
 *   stats: {
 *     totalRecords: number,
 *     validListedTime: number,
 *     invalidOrEmptyListedTime: number,
 *     missingCompanyCount: number,
 *     formatBreakdown: Record<string, number>
 *   }
 * }}
 */
export function normalizeDatasetRecords(rawRecords) {
  const jobs = [];
  const formatBreakdown = {};
  let validListedTime = 0;
  let invalidOrEmptyListedTime = 0;
  let missingCompanyCount = 0;
  let maxTimestamp = -Infinity;

  for (let i = 0; i < rawRecords.length; i++) {
    const raw = rawRecords[i] || {};
    const title = raw.title ? String(raw.title).trim() : "Tanpa Judul Lowongan";
    const rawCompany = raw.company_name ? String(raw.company_name).trim() : "";
    const hasCompany = rawCompany.length > 0;
    if (!hasCompany) {
      missingCompanyCount++;
    }

    const timeInfo = normalizeListedTime(raw.listed_time);
    formatBreakdown[timeInfo.format] = (formatBreakdown[timeInfo.format] || 0) + 1;

    if (timeInfo.valid) {
      validListedTime++;
      if (timeInfo.timestampMs > maxTimestamp) {
        maxTimestamp = timeInfo.timestampMs;
      }
    } else {
      invalidOrEmptyListedTime++;
    }

    jobs.push({
      id: raw.job_id ? String(raw.job_id).trim() : `row-${i + 1}`,
      title,
      company_name: hasCompany ? rawCompany : "Perusahaan Tidak Dicantumkan",
      hasCompany,
      listed_time_raw: timeInfo.rawValue,
      listed_time_ms: timeInfo.timestampMs,
      listed_time_valid: timeInfo.valid,
      listed_time_format: timeInfo.format,
      listed_time_formatted: timeInfo.formattedDate,
      location: raw.location ? String(raw.location).trim() : "-",
      work_type: raw.work_type || raw.formatted_work_type || "-",
      experience_level: raw.experience_level || raw.formatted_experience_level || "-",
      job_posting_url: raw.job_posting_url ? String(raw.job_posting_url).trim() : "",
    });
  }

  // Hitung label selisih relatif terhadap posting terbaru pada dataset
  if (Number.isFinite(maxTimestamp)) {
    for (let i = 0; i < jobs.length; i++) {
      if (jobs[i].listed_time_valid) {
        const diffHours = Math.max(0, Math.round((maxTimestamp - jobs[i].listed_time_ms) / 3600000));
        if (diffHours < 1) {
          jobs[i].relative_to_latest = "Terbaru di dataset";
        } else if (diffHours < 24) {
          jobs[i].relative_to_latest = `${diffHours} jam sebelum terbaru`;
        } else {
          const diffDays = Math.floor(diffHours / 24);
          jobs[i].relative_to_latest = `${diffDays} hari sebelum terbaru`;
        }
      } else {
        jobs[i].relative_to_latest = "Waktu tidak valid";
      }
    }
  }

  return {
    jobs,
    stats: {
      totalRecords: jobs.length,
      validListedTime,
      invalidOrEmptyListedTime,
      missingCompanyCount,
      formatBreakdown,
    },
  };
}
