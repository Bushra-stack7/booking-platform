<?php

namespace App\Http\Requests\Owner;

use App\Models\Service;

class UpdateServiceRequest extends AbstractServiceRequest
{
    public function authorize(): bool
    {
        /** @var Service|null $service */
        $service = $this->route('service');

        return $service !== null && ($this->user()?->can('update', $service) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return $this->serviceRules(true);
    }
}
