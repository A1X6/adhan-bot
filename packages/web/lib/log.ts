import { createLogger } from '@adhan/shared/log'

export { errorText } from '@adhan/shared/log'
export const log = createLogger({
  endpoint: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || undefined,
  serviceName: process.env.OTEL_SERVICE_NAME || 'adhan-web',
})
