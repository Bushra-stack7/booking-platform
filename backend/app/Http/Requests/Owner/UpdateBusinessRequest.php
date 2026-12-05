<?php

namespace App\Http\Requests\Owner;

use App\Models\Business;

class UpdateBusinessRequest extends AbstractBusinessRequest
{
    public function authorize(): bool
    {
        /** @var Business|null $business */
        $business = $this->route('business');

        return $business !== null && ($this->user()?->can('update', $business) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return $this->businessRules(true);
    }
}
