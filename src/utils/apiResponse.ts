export function successResponse<T>(data: T, message = "success") {
  return { status: "success", message, data };
}

export function errorResponse(message: string, code = 400) {
  return { status: "error", message, code };
}
