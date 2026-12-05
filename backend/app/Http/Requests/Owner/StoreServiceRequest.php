<?php

namespace App\Http\Requests\Owner;

use App\Models\Business;
use App\Models\Service;

class StoreServiceRequest extends AbstractServiceRequest
{
    public function authorize(): bool
    {
        /** @var Business|null $business */
        $business = $this->route('business');

        return $business !== null && ($this->user()?->can('create', [Service::class, $business]) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return $this->serviceRules(false);
    }
}
