<?php

namespace App\Http\Requests\Owner;

use Closure;
use Illuminate\Foundation\Http\FormRequest;

abstract class AbstractServiceRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    protected function serviceRules(bool $isUpdate): array
    {
        $req = $isUpdate ? 'sometimes' : 'required';

        return [
            'name' => [$req, 'required', 'string', 'min:2', 'max:150'],
            'description' => ['nullable', 'string', 'max:2000'],
            'duration_minutes' => [
                $req,
                'required',
                'integer',
                'min:5',
                'max:480',
                function (string $attribute, mixed $value, Closure $fail): void {
                    if (is_numeric($value) && ((int) $value) % 5 !== 0) {
                        $fail('Service duration must be a multiple of 5 minutes.');
                    }
                },
            ],
            'price_cents' => [$req, 'required', 'integer', 'min:0', 'max:10000000'],
            'currency' => ['sometimes', 'string', 'size:3', 'alpha'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
