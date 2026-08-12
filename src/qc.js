export function mean(values) {
  assertFiniteValues(values, 'mean');
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function sampleStandardDeviation(values) {
  assertFiniteValues(values, 'sample standard deviation');
  if (values.length < 2) {
    throw new Error('At least two values are required for sample standard deviation.');
  }

  const average = mean(values);
  const squaredError = values.reduce(
    (sum, value) => sum + (value - average) ** 2,
    0,
  );
  return Math.sqrt(squaredError / (values.length - 1));
}

export function coefficientOfVariation(values) {
  const average = mean(values);
  if (Math.abs(average) < Number.EPSILON) return null;
  return (sampleStandardDeviation(values) / Math.abs(average)) * 100;
}

export function zPrime(positiveValues, negativeValues) {
  const positiveMean = mean(positiveValues);
  const negativeMean = mean(negativeValues);
  const separation = Math.abs(positiveMean - negativeMean);

  if (separation < Number.EPSILON) {
    throw new Error('Positive and negative control means must be different.');
  }

  return 1 - (
    3 * (
      sampleStandardDeviation(positiveValues)
      + sampleStandardDeviation(negativeValues)
    )
  ) / separation;
}

export function normalizeToControls(value, positiveMean, negativeMean) {
  const separation = positiveMean - negativeMean;
  if (Math.abs(separation) < Number.EPSILON) {
    throw new Error('Positive and negative control means must be different.');
  }
  return ((value - negativeMean) / separation) * 100;
}

export function parsePlateCsv(text) {
  const lines = String(text)
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);

  if (lines.length < 2) {
    throw new Error('CSV must include a header and at least one data row.');
  }

  const headers = splitCsvLine(lines[0]).map((header) => header.trim().toLowerCase());
  const wellIndex = headers.indexOf('well');
  const roleIndex = headers.indexOf('role');
  const valueIndex = headers.indexOf('value');

  if ([wellIndex, roleIndex, valueIndex].some((index) => index < 0)) {
    throw new Error('CSV headers must include well, role, and value.');
  }

  return lines.slice(1).map((line, index) => {
    const cells = splitCsvLine(line);
    const well = (cells[wellIndex] ?? '').trim().toUpperCase();
    const role = normalizeRole(cells[roleIndex]);
    const value = Number((cells[valueIndex] ?? '').trim());

    if (!/^[A-Z]{1,2}\d{1,3}$/.test(well)) {
      throw new Error(`Row ${index + 2}: invalid well identifier "${well}".`);
    }
    if (!role) {
      throw new Error(`Row ${index + 2}: role must be positive, negative, or sample.`);
    }
    if (!Number.isFinite(value)) {
      throw new Error(`Row ${index + 2}: value must be numeric.`);
    }

    return { well, role, value };
  });
}

export function analyzePlate(rows, options = {}) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('At least one plate row is required.');
  }

  const threshold = Number(options.hitThreshold ?? 50);
  if (!Number.isFinite(threshold)) {
    throw new Error('Hit threshold must be numeric.');
  }

  const positiveValues = rows
    .filter((row) => row.role === 'positive')
    .map((row) => row.value);
  const negativeValues = rows
    .filter((row) => row.role === 'negative')
    .map((row) => row.value);

  if (positiveValues.length < 2 || negativeValues.length < 2) {
    throw new Error('At least two positive and two negative control wells are required.');
  }

  const positiveMean = mean(positiveValues);
  const negativeMean = mean(negativeValues);
  const positiveSd = sampleStandardDeviation(positiveValues);
  const negativeSd = sampleStandardDeviation(negativeValues);
  const signalToBackground = Math.abs(negativeMean) < Number.EPSILON
    ? null
    : positiveMean / negativeMean;

  const analyzedRows = rows.map((row) => {
    const normalizedPercent = normalizeToControls(row.value, positiveMean, negativeMean);
    return {
      ...row,
      normalizedPercent,
      hit: row.role === 'sample' && normalizedPercent >= threshold,
    };
  });

  return {
    controls: {
      positive: {
        count: positiveValues.length,
        mean: positiveMean,
        sd: positiveSd,
        cvPercent: coefficientOfVariation(positiveValues),
      },
      negative: {
        count: negativeValues.length,
        mean: negativeMean,
        sd: negativeSd,
        cvPercent: coefficientOfVariation(negativeValues),
      },
    },
    metrics: {
      zPrime: zPrime(positiveValues, negativeValues),
      signalToBackground,
      controlSeparation: Math.abs(positiveMean - negativeMean),
      hitThreshold: threshold,
      hitCount: analyzedRows.filter((row) => row.hit).length,
    },
    rows: analyzedRows,
  };
}

export function resultsToCsv(analysis) {
  const rows = ['well,role,value,normalized_percent,hit'];
  for (const row of analysis.rows) {
    rows.push([
      row.well,
      row.role,
      row.value,
      row.normalizedPercent.toFixed(6),
      row.hit ? 'true' : 'false',
    ].join(','));
  }
  return rows.join('\n');
}

function normalizeRole(value) {
  const role = String(value ?? '').trim().toLowerCase();
  const aliases = {
    pos: 'positive',
    positive: 'positive',
    'positive control': 'positive',
    neg: 'negative',
    negative: 'negative',
    'negative control': 'negative',
    sample: 'sample',
    test: 'sample',
  };
  return aliases[role] ?? null;
}

function splitCsvLine(line) {
  const cells = [];
  let current = '';
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === ',' && !quoted) {
      cells.push(current);
      current = '';
    } else {
      current += character;
    }
  }

  if (quoted) throw new Error('CSV contains an unclosed quoted field.');
  cells.push(current);
  return cells;
}

function assertFiniteValues(values, operation) {
  if (!Array.isArray(values) || values.length === 0) {
    throw new Error(`At least one value is required for ${operation}.`);
  }
  if (values.some((value) => !Number.isFinite(value))) {
    throw new Error(`All values must be finite numbers for ${operation}.`);
  }
}

