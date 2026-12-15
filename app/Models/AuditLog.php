<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Http\Request;

class AuditLog extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'user_name',
        'user_email',
        'action',
        'module',
        'auditable_type',
        'auditable_id',
        'subject_label',
        'description',
        'old_values',
        'new_values',
        'ip_address',
        'user_agent',
    ];

    /**
     * @var array<string, string>
     */
    protected $casts = [
        'old_values' => 'array',
        'new_values' => 'array',
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Record a structured admin audit trail entry.
     *
     * @param  array<string, mixed>|null  $oldValues
     * @param  array<string, mixed>|null  $newValues
     */
    public static function record(
        string $action,
        string $module,
        string $description,
        ?Model $subject = null,
        ?string $subjectLabel = null,
        ?array $oldValues = null,
        ?array $newValues = null,
        ?Request $request = null,
    ): self {
        $activeRequest = $request ?? (app()->bound('request') ? request() : null);
        $actor = auth()->user();

        return static::create([
            'user_id' => $actor?->getAuthIdentifier(),
            'user_name' => $actor?->name ?? 'System',
            'user_email' => $actor?->email,
            'action' => $action,
            'module' => $module,
            'auditable_type' => $subject !== null ? class_basename($subject) : null,
            'auditable_id' => $subject?->getKey(),
            'subject_label' => $subjectLabel,
            'description' => $description,
            'old_values' => ! empty($oldValues) ? $oldValues : null,
            'new_values' => ! empty($newValues) ? $newValues : null,
            'ip_address' => $activeRequest?->ip(),
            'user_agent' => $activeRequest?->userAgent() ? mb_substr((string) $activeRequest->userAgent(), 0, 500) : null,
        ]);
    }

    /**
     * Extract only attributes whose values meaningfully changed between before and after states.
     *
     * @param  array<string, mixed>  $before
     * @param  array<string, mixed>  $after
     * @return array{old: array<string, mixed>, new: array<string, mixed>}
     */
    public static function diffAttributes(array $before, array $after): array
    {
        $oldChanged = [];
        $newChanged = [];

        foreach ($after as $key => $newVal) {
            $oldVal = $before[$key] ?? null;

            $normOld = $oldVal === '' ? null : $oldVal;
            $normNew = $newVal === '' ? null : $newVal;

            if (is_numeric($normOld) && is_numeric($normNew) && (float) $normOld === (float) $normNew) {
                continue;
            }

            if ($normOld !== $normNew) {
                $oldChanged[$key] = $normOld;
                $newChanged[$key] = $normNew;
            }
        }

        return [
            'old' => $oldChanged,
            'new' => $newChanged,
        ];
    }
}
