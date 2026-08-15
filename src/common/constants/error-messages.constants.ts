import { HttpStatus } from '@nestjs/common';

const STATUS_MESSAGES: Partial<Record<HttpStatus, string>> = {
  [HttpStatus.BAD_REQUEST]: 'Requisição inválida.',
  [HttpStatus.UNAUTHORIZED]: 'Não autorizado. Faça login novamente.',
  [HttpStatus.FORBIDDEN]: 'Acesso negado.',
  [HttpStatus.NOT_FOUND]: 'Recurso não encontrado.',
  [HttpStatus.CONFLICT]: 'Conflito: o recurso já existe.',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'Dados inválidos.',
  [HttpStatus.TOO_MANY_REQUESTS]:
    'Muitas requisições. Tente novamente em instantes.',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'Erro interno do servidor.',
};

const KNOWN_ENGLISH_MESSAGES: Record<string, string> = {
  'Bad Request': STATUS_MESSAGES[HttpStatus.BAD_REQUEST]!,
  Unauthorized: STATUS_MESSAGES[HttpStatus.UNAUTHORIZED]!,
  Forbidden: STATUS_MESSAGES[HttpStatus.FORBIDDEN]!,
  'Not Found': STATUS_MESSAGES[HttpStatus.NOT_FOUND]!,
  Conflict: STATUS_MESSAGES[HttpStatus.CONFLICT]!,
  'Unprocessable Entity': STATUS_MESSAGES[HttpStatus.UNPROCESSABLE_ENTITY]!,
  'Internal Server Error': STATUS_MESSAGES[HttpStatus.INTERNAL_SERVER_ERROR]!,
};

// Mensagem gerada pelo router do Nest/Express para rota inexistente, ex: "Cannot GET /foo".
const UNMATCHED_ROUTE_PATTERN =
  /^Cannot (GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS) /;

/**
 * Traduz mensagens padrão do NestJS/HTTP para PT-BR. Mensagens já
 * customizadas (lançadas pelo próprio código de domínio) passam direto.
 */
export function translateMessage(
  raw: string | string[] | undefined,
  status: HttpStatus,
): string | string[] {
  if (Array.isArray(raw)) {
    return raw;
  }
  if (raw && KNOWN_ENGLISH_MESSAGES[raw]) {
    return KNOWN_ENGLISH_MESSAGES[raw];
  }
  if (raw && UNMATCHED_ROUTE_PATTERN.test(raw)) {
    return STATUS_MESSAGES[status] ?? 'Recurso não encontrado.';
  }
  return raw ?? STATUS_MESSAGES[status] ?? 'Erro desconhecido.';
}
