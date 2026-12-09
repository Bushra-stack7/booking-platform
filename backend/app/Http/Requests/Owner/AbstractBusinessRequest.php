<?php

namespace App\Http\Requests\Owner;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

abstract class AbstractBusinessRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    protected function businessRules(bool $isUpdate): array
    {
        $req = $isUpdate ? 'sometimes' : 'required';

        return [
            'name' => [$req, 'required', 'string', 'min:2', 'max:150'],
            'description' => ['nullable', 'string', 'max:2000'],
            'category_id' => [
                'nullable',
                'integer',
                Rule::exists('categories', 'id')->where('is_active', true),
            ],
            'category' => [
                $isUpdate ? 'sometimes' : 'required_without:category_id',
                'nullable',
                'string',
                'min:2',
                'max:80',
            ],
            'phone' => [$req, 'required', 'string', 'min:5', 'max:30'],
            'email' => [$req, 'required', 'email', 'max:255'],
            'address' => [$req, 'required', 'string', 'min:3', 'max:255'],
            'city' => [$req, 'required', 'string', 'min:2', 'max:100'],
            'timezone' => [$req, 'required', 'string', 'timezone:all'],
            'auto_confirm_bookings' => ['sometimes', 'boolean'],
            'slot_interval_minutes' => ['sometimes', 'integer', Rule::in([5, 10, 15, 20, 30, 60])],
            'booking_lead_time_minutes' => ['sometimes', 'integer', 'min:0', 'max:10080'],
            'max_advance_booking_days' => ['sometimes', 'integer', 'min:1', 'max:365'],
        ];
    }
}
