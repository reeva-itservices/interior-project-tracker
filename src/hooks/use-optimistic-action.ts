"use client";

import { useState, useCallback, useTransition } from "react";
import { toast } from "sonner";

type ActionResult<T = unknown> = {
  data?: T;
  error?: Record<string, string[]> | null;
};

interface UseOptimisticActionOptions<TInput, TResult> {
  action: (input: TInput) => Promise<ActionResult<TResult>>;
  onSuccess?: (data: TResult | undefined) => void;
  onError?: (error: Record<string, string[]>) => void;
  successMessage?: string;
  errorMessage?: string;
}

/**
 * Wraps a Server Action with pending state, error handling, and automatic toasts.
 *
 * Usage:
 * ```tsx
 * const { execute, isPending } = useOptimisticAction({
 *   action: (formData: FormData) => createRoom(formData),
 *   successMessage: "Room created!",
 * });
 * ```
 */
export function useOptimisticAction<TInput = FormData, TResult = unknown>({
  action,
  onSuccess,
  onError,
  successMessage,
  errorMessage = "Something went wrong",
}: UseOptimisticActionOptions<TInput, TResult>) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<Record<string, string[]> | null>(null);

  const execute = useCallback(
    (input: TInput) => {
      setError(null);
      startTransition(async () => {
        const result = await action(input);

        if (result.error) {
          setError(result.error);
          const msg =
            "_form" in result.error
              ? result.error._form[0]
              : errorMessage;
          toast.error(msg);
          onError?.(result.error);
        } else {
          if (successMessage) toast.success(successMessage);
          onSuccess?.(result.data);
        }
      });
    },
    [action, onSuccess, onError, successMessage, errorMessage]
  );

  return { execute, isPending, error };
}
