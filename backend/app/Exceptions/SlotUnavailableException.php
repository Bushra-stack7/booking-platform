<?php

namespace App\Exceptions;

use Exception;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\Response;

class SlotUnavailableException extends Exception
{
    public function __construct(
        string $message = 'The selected time slot is no longer available.',
        private readonly string $field = 'starts_at',
    ) {
        parent::__construct($message);
    }

    public function render(): JsonResponse
    {
        return response()->json([
            'message' => $this->getMessage(),
            'errors' => [
                $this->field => [$this->getMessage()],
            ],
        ], Response::HTTP_CONFLICT);
    }
}
