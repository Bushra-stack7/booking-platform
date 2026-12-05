<?php

namespace App\Http\Requests\Owner;

use App\Models\Business;

class StoreBusinessRequest extends AbstractBusinessRequest
{
    public function authorize(): bool
    {
        return $this->user()?->can('create', Business::class) ?? false;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return $this->businessRules(false);
    }
}
