<?php

namespace App\Http\Requests\Owner;

use App\Models\Business;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class UpsertWorkingHoursRequest extends FormRequest
{
    public function authorize(): bool
    {
        /** @var Business|null $business */
        $business = $this->route('business');

        return $business !== null && ($this->user()?->can('manage', $business) ?? false);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'hours' => ['required', 'array', 'max:28'],
            'hours.*.day_of_week' => ['required', 'integer', 'between:0,6'],
            'hours.*.is_closed' => ['required', 'boolean'],
            'hours.*.start_time' => ['required', 'date_format:H:i'],
            'hours.*.end_time' => ['required', 'date_format:H:i'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $hours = $this->input('hours', []);
                $byDay = [];

                foreach ($hours as $index => $entry) {
                    $day = (int) $entry['day_of_week'];
                    $isClosed = (bool) $entry['is_closed'];

                    if (! $isClosed && $entry['end_time'] <= $entry['start_time']) {
                        $validator->errors()->add(
                            "hours.{$index}.end_time",
                            'End time must be strictly after start time.',
                        );
                    }

                    $byDay[$day][] = ['index' => $index, 'entry' => $entry];
                }

                foreach ($byDay as $entries) {
                    $hasClosed = collect($entries)->contains(fn ($item) => (bool) $item['entry']['is_closed']);
                    if ($hasClosed && count($entries) > 1) {
                        $firstIdx = $entries[0]['index'];
                        $validator->errors()->add(
                            "hours.{$firstIdx}.is_closed",
                            'A day marked as closed cannot have additional working shifts.',
                        );

                        continue;
                    }

                    usort($entries, fn ($a, $b) => strcmp($a['entry']['start_time'], $b['entry']['start_time']));
                    for ($i = 1, $len = count($entries); $i < $len; $i++) {
                        $prev = $entries[$i - 1]['entry'];
                        $curr = $entries[$i]['entry'];
                        if ($curr['start_time'] < $prev['end_time']) {
                            $idx = $entries[$i]['index'];
                            $validator->errors()->add(
                                "hours.{$idx}.start_time",
                                'Working hour intervals on the same day cannot overlap.',
                            );
                        }
                    }
                }
            },
        ];
    }
}
