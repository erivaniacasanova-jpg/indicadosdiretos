export const INVALID_RESPONSE_MESSAGE =
  'Senha inválida ou nenhum dado encontrado. Verifique e tente novamente.';

export interface ExtraField {
  label: string;
  value: string;
}

export interface ParsedSuccessResult {
  status: 'success';
  leadMessage: string | null;
  indicados: string[];
  totalIndicados: string | null;
  valorTotal: string | null;
  extraNotes: string | null;
  extraFields: ExtraField[];
  rawDisplayText: string;
}

export interface ParsedInvalidResult {
  status: 'invalid';
  message: string;
}

export type WebhookParseResult = ParsedSuccessResult | ParsedInvalidResult;

const NOT_FOUND_PATTERN =
  /(senha\s*(inv[aá]lida|incorreta|errada)|nenhum\s*(dado|indicado|registro)\s*(foi\s*)?encontrado|dados\s*n[aã]o\s*encontrados|usu[aá]rio\s*n[aã]o\s*encontrado|acesso\s*negado|n[aã]o\s*autorizado)/i;

function normalizeWhitespace(input: string): string {
  return input.replace(/\s+/g, ' ').trim();
}

function parseBracketList(bracketBlock: string): string[] {
  try {
    const parsed = JSON.parse(bracketBlock);
    if (Array.isArray(parsed)) {
      return parsed
        .map((item) => (typeof item === 'string' ? item.trim() : JSON.stringify(item)))
        .filter((item) => item.length > 0);
    }
  } catch {
    // Fallback for single-quoted or unquoted items inside [...]
  }

  const inner = bracketBlock.slice(1, -1).trim();
  if (!inner) return [];

  return inner
    .split(',')
    .map((item) => item.trim().replace(/^["']|["']$/g, '').trim())
    .filter((item) => item.length > 0);
}

function formatKeyLabel(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^\w/, (c) => c.toUpperCase());
}

function formatFieldValue(val: unknown): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (Array.isArray(val)) {
    return val.map((item) => formatFieldValue(item)).filter(Boolean).join(', ');
  }
  return JSON.stringify(val);
}

function parseTextContent(
  text: string,
  existingFields: ExtraField[] = [],
  rawOverride?: string
): WebhookParseResult {
  const cleaned = text.trim();
  if (!cleaned) {
    return { status: 'invalid', message: INVALID_RESPONSE_MESSAGE };
  }

  // Extract bracket list if present (e.g. ["Alex","Gilmar",...])
  const bracketMatch = cleaned.match(/\[[\s\S]*?\]/);
  const indicados = bracketMatch ? parseBracketList(bracketMatch[0]) : [];

  // Extract total count
  const totalMatch =
    cleaned.match(/total\s+de\s+indicados(?:\s+diretos)?\s*[:\-]?\s*(\d+)/i) ||
    cleaned.match(/indicados\s+diretos\s*[:\-]?\s*(\d+)/i) ||
    cleaned.match(/total\s*[:\-]\s*(\d+)/i);
  const totalIndicados = totalMatch ? totalMatch[1] : null;

  // Extract monetary value
  const valorMatch =
    cleaned.match(
      /valor\s+total(?:\s+a\s+receber)?(?:\s+por\s+todas\s+as\s+indica[çc][õo]es)?\s*[:\-]?\s*(R\$\s*[\d.,]+(?:\s*reais)?)/i
    ) || cleaned.match(/(R\$\s*[\d.,]+(?:\s*reais)?)/i);
  const valorTotal = valorMatch ? normalizeWhitespace(valorMatch[1]) : null;

  // Check if response explicitly indicates invalid password / nothing found
  if (
    NOT_FOUND_PATTERN.test(cleaned) &&
    indicados.length === 0 &&
    !valorTotal &&
    (!totalIndicados || totalIndicados === '0')
  ) {
    return { status: 'invalid', message: INVALID_RESPONSE_MESSAGE };
  }

  // If the text was literally just an empty array "[]" with nothing else
  if (bracketMatch && normalizeWhitespace(cleaned) === bracketMatch[0] && indicados.length === 0) {
    return { status: 'invalid', message: INVALID_RESPONSE_MESSAGE };
  }

  // Extract lead message (typically text before the bracket list) and remaining notes
  let leadMessage: string | null = null;
  let remaining = cleaned;

  if (bracketMatch && bracketMatch.index !== undefined) {
    const beforeBracket = normalizeWhitespace(cleaned.slice(0, bracketMatch.index));
    if (beforeBracket) {
      leadMessage = beforeBracket;
    }
    remaining =
      cleaned.slice(0, bracketMatch.index) +
      ' ' +
      cleaned.slice(bracketMatch.index + bracketMatch[0].length);
  }

  if (leadMessage) {
    remaining = remaining.replace(leadMessage, '');
  }
  if (totalMatch) {
    remaining = remaining.replace(totalMatch[0], '');
  }
  if (valorMatch) {
    remaining = remaining.replace(valorMatch[0], '');
  }

  const normalizedRemaining = remaining
    .split(/\r?\n/)
    .map((line) => normalizeWhitespace(line))
    .filter((line) => line.length > 0)
    .join('\n')
    .replace(/^[.,;:\-\s]+|[.,;:\-\s]+$/g, '')
    .trim();

  return {
    status: 'success',
    leadMessage,
    indicados,
    totalIndicados:
      totalIndicados ?? (indicados.length > 0 ? String(indicados.length) : null),
    valorTotal,
    extraNotes: normalizedRemaining.length > 0 ? normalizedRemaining : null,
    extraFields: existingFields,
    rawDisplayText: rawOverride ?? cleaned,
  };
}

function parseJsonValue(parsed: unknown, rawText: string): WebhookParseResult {
  if (parsed === null || parsed === undefined) {
    return { status: 'invalid', message: INVALID_RESPONSE_MESSAGE };
  }

  if (typeof parsed === 'string') {
    return parseTextContent(parsed, [], parsed.trim() || rawText.trim());
  }

  if (typeof parsed === 'number' || typeof parsed === 'boolean') {
    if (parsed === false) {
      return { status: 'invalid', message: INVALID_RESPONSE_MESSAGE };
    }
    return {
      status: 'success',
      leadMessage: null,
      indicados: [],
      totalIndicados: null,
      valorTotal: null,
      extraNotes: String(parsed),
      extraFields: [],
      rawDisplayText: rawText.trim(),
    };
  }

  if (Array.isArray(parsed)) {
    if (parsed.length === 0) {
      return { status: 'invalid', message: INVALID_RESPONSE_MESSAGE };
    }

    // Common n8n / FiqOn pattern: [{ message: "..." }] or [{ text: "..." }]
    if (parsed.length === 1 && typeof parsed[0] === 'object' && parsed[0] !== null) {
      return parseJsonValue(parsed[0], rawText);
    }

    const stringItems = parsed.filter((item): item is string => typeof item === 'string');
    if (stringItems.length === parsed.length) {
      return {
        status: 'success',
        leadMessage: null,
        indicados: stringItems.map((s) => s.trim()).filter(Boolean),
        totalIndicados: String(stringItems.length),
        valorTotal: null,
        extraNotes: null,
        extraFields: [],
        rawDisplayText: JSON.stringify(parsed, null, 2),
      };
    }

    const extraFields: ExtraField[] = parsed.map((item, idx) => ({
      label: `Registro ${idx + 1}`,
      value: formatFieldValue(item),
    }));

    return {
      status: 'success',
      leadMessage: null,
      indicados: [],
      totalIndicados: String(parsed.length),
      valorTotal: null,
      extraNotes: null,
      extraFields,
      rawDisplayText: JSON.stringify(parsed, null, 2),
    };
  }

  if (typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    const keys = Object.keys(obj);

    if (keys.length === 0) {
      return { status: 'invalid', message: INVALID_RESPONSE_MESSAGE };
    }

    if (
      obj.error === true ||
      obj.erro === true ||
      obj.valid === false ||
      obj.valido === false ||
      obj.found === false ||
      obj.encontrado === false ||
      obj.success === false ||
      obj.sucesso === false
    ) {
      return { status: 'invalid', message: INVALID_RESPONSE_MESSAGE };
    }

    const consumedKeys = new Set<string>();

    // Check if there's a primary text/message wrapper
    const textCandidateKeys = [
      'message',
      'mensagem',
      'text',
      'texto',
      'response',
      'resposta',
      'output',
      'result',
      'resultado',
      'body',
      'conteudo',
      'content',
    ];

    let primaryText: string | null = null;
    for (const key of textCandidateKeys) {
      const val = obj[key];
      if (typeof val === 'string' && val.trim().length > 0) {
        primaryText = val.trim();
        consumedKeys.add(key);
        break;
      }
    }

    // Also unwrap nested `data` / `dados` if it's an object or string
    if (!primaryText && obj.data !== undefined) {
      if (typeof obj.data === 'string' && obj.data.trim()) {
        primaryText = obj.data.trim();
        consumedKeys.add('data');
      } else if (typeof obj.data === 'object' && obj.data !== null && keys.length === 1) {
        return parseJsonValue(obj.data, rawText);
      }
    }
    if (!primaryText && obj.dados !== undefined) {
      if (typeof obj.dados === 'string' && obj.dados.trim()) {
        primaryText = obj.dados.trim();
        consumedKeys.add('dados');
      } else if (typeof obj.dados === 'object' && obj.dados !== null && keys.length === 1) {
        return parseJsonValue(obj.dados, rawText);
      }
    }

    // Collect structured list, total, and value fields
    let indicados: string[] = [];
    const listKeys = ['indicados', 'nomes', 'names', 'referrals', 'lista', 'items'];
    for (const key of listKeys) {
      if (Array.isArray(obj[key])) {
        indicados = (obj[key] as unknown[])
          .map((item) => formatFieldValue(item))
          .filter(Boolean);
        consumedKeys.add(key);
        break;
      }
    }

    let totalIndicados: string | null = null;
    const totalKeys = [
      'total_indicados_diretos',
      'total_indicados',
      'totalIndicados',
      'total',
      'quantidade',
      'count',
    ];
    for (const key of totalKeys) {
      if (obj[key] !== undefined && obj[key] !== null && String(obj[key]).trim() !== '') {
        totalIndicados = String(obj[key]).trim();
        consumedKeys.add(key);
        break;
      }
    }

    let valorTotal: string | null = null;
    const valueKeys = [
      'valor_total',
      'valorTotal',
      'valor_a_receber',
      'valorReceber',
      'total_receber',
      'valor',
      'amount',
      'commission',
    ];
    for (const key of valueKeys) {
      if (obj[key] !== undefined && obj[key] !== null && String(obj[key]).trim() !== '') {
        valorTotal = String(obj[key]).trim();
        consumedKeys.add(key);
        break;
      }
    }

    const extraFields: ExtraField[] = [];
    for (const key of keys) {
      if (consumedKeys.has(key)) continue;
      const formatted = formatFieldValue(obj[key]);
      if (formatted) {
        extraFields.push({
          label: formatKeyLabel(key),
          value: formatted,
        });
      }
    }

    if (primaryText) {
      const parsedFromText = parseTextContent(
        primaryText,
        extraFields,
        keys.length === 1 ? primaryText : JSON.stringify(obj, null, 2)
      );
      if (parsedFromText.status === 'invalid') {
        return parsedFromText;
      }
      return {
        ...parsedFromText,
        indicados: indicados.length > 0 ? indicados : parsedFromText.indicados,
        totalIndicados: totalIndicados ?? parsedFromText.totalIndicados,
        valorTotal: valorTotal ?? parsedFromText.valorTotal,
      };
    }

    // Check if object only contains empty values
    if (
      indicados.length === 0 &&
      !totalIndicados &&
      !valorTotal &&
      extraFields.length === 0
    ) {
      return { status: 'invalid', message: INVALID_RESPONSE_MESSAGE };
    }

    // Check if all extraFields just say "não encontrado" / "senha inválida"
    const joinedFields = extraFields.map((f) => f.value).join(' ');
    if (
      indicados.length === 0 &&
      !totalIndicados &&
      !valorTotal &&
      NOT_FOUND_PATTERN.test(joinedFields)
    ) {
      return { status: 'invalid', message: INVALID_RESPONSE_MESSAGE };
    }

    return {
      status: 'success',
      leadMessage: null,
      indicados,
      totalIndicados: totalIndicados ?? (indicados.length > 0 ? String(indicados.length) : null),
      valorTotal,
      extraNotes: null,
      extraFields,
      rawDisplayText: JSON.stringify(obj, null, 2),
    };
  }

  return { status: 'invalid', message: INVALID_RESPONSE_MESSAGE };
}

export function parseWebhookResponse(
  httpOk: boolean,
  _status: number,
  rawText: string
): WebhookParseResult {
  if (!httpOk) {
    return { status: 'invalid', message: INVALID_RESPONSE_MESSAGE };
  }

  const trimmed = rawText.trim();
  if (!trimmed) {
    return { status: 'invalid', message: INVALID_RESPONSE_MESSAGE };
  }

  // Try parsing as JSON first
  try {
    const parsedJson: unknown = JSON.parse(trimmed);
    return parseJsonValue(parsedJson, trimmed);
  } catch {
    // Response is plain text (not JSON)
    return parseTextContent(trimmed);
  }
}
