export type LogLevel = 'info' | 'warn' | 'error';
export type LogFields = Record<string, string | number | boolean | null>;
export type Log = (level: LogLevel, event: string, fields?: LogFields) => void;

const SEVERITY: Record<LogLevel, number> = { info: 9, warn: 13, error: 17 };
const SEND_TIMEOUT_MS = 3_000;

type LoggerOptions = {
  /** The OpenTelemetry collector, such as http://localhost:4318. Without it, lines only go to the console. */
  endpoint?: string;
  serviceName: string;
  fetch?: typeof fetch;
  now?: () => number;
  write?: (level: LogLevel, line: string) => void;
};

function toAttribute([key, value]: [string, string | number | boolean | null]) {
  if (typeof value === 'number') return { key, value: { doubleValue: value } };
  if (typeof value === 'boolean') return { key, value: { boolValue: value } };
  return { key, value: { stringValue: String(value) } };
}

// OTLP over HTTP with a JSON body (opentelemetry.io/docs/specs/otlp). One small request per line is
// enough here: the bot and the website log a few lines a minute, and the OpenTelemetry packages would add nine.
function toOtlp(serviceName: string, now: number, level: LogLevel, event: string, fields: LogFields) {
  return {
    resourceLogs: [
      {
        resource: { attributes: [toAttribute(['service.name', serviceName])] },
        scopeLogs: [
          {
            scope: { name: 'adhan' },
            logRecords: [
              {
                timeUnixNano: `${now}000000`,
                severityNumber: SEVERITY[level],
                severityText: level,
                body: { stringValue: event },
                attributes: Object.entries({ event, ...fields }).map(toAttribute),
              },
            ],
          },
        ],
      },
    ],
  };
}

export function createLogger(options: LoggerOptions): Log {
  const send = options.fetch ?? fetch;
  const now = options.now ?? Date.now;
  const write = options.write ?? ((level, line) => console[level](line));

  return (level, event, fields = {}) => {
    write(level, JSON.stringify({ level, event, ...fields }));
    if (!options.endpoint) return;
    send(`${options.endpoint}/v1/logs`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(toOtlp(options.serviceName, now(), level, event, fields)),
      signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
    }).catch((error: unknown) => write('warn', `The log line ${event} was not sent: ${errorText(error)}`));
  };
}

export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export const log = createLogger({
  endpoint: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || undefined,
  serviceName: process.env.OTEL_SERVICE_NAME || 'adhan',
});
