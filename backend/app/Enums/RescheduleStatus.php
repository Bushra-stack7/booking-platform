<?php

namespace App\Enums;

enum RescheduleStatus: string
{
    case Pending = 'pending';
    case Approved = 'approved';
    case Rejected = 'rejected';
}
