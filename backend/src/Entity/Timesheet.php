<?php

namespace App\Entity;

use App\Repository\TimesheetRepository;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: TimesheetRepository::class)]
#[ORM\Table(name: 'timesheet')]
class Timesheet
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(name: 'work_date', type: 'date_immutable')]
    private \DateTimeImmutable $workDate;

    #[ORM\Column(type: 'text', nullable: true)]
    private ?string $description = null;

    #[ORM\Column(type: 'boolean')]
    private bool $billable = true;

    #[ORM\Column(length: 30)]
    private string $status = 'draft';

    #[ORM\Column(name: 'user_id')]
    private int $userId = 0;

    #[ORM\Column(name: 'project_id')]
    private int $projectId = 0;

    public function __construct()
    {
        $this->workDate = new \DateTimeImmutable('today');
    }

    public function getId(): ?int { return $this->id; }

    public function getWorkDate(): \DateTimeImmutable { return $this->workDate; }
    public function setWorkDate(\DateTimeImmutable $workDate): self { $this->workDate = $workDate; return $this; }

    public function getDescription(): ?string { return $this->description; }
    public function setDescription(?string $description): self { $this->description = $description; return $this; }

    public function isBillable(): bool { return $this->billable; }
    public function setBillable(bool $billable): self { $this->billable = $billable; return $this; }

    public function getStatus(): string { return $this->status; }
    public function setStatus(string $status): self { $this->status = $status; return $this; }

    public function getUserId(): int { return $this->userId; }
    public function setUserId(int $userId): self { $this->userId = $userId; return $this; }

    public function getProjectId(): int { return $this->projectId; }
    public function setProjectId(int $projectId): self { $this->projectId = $projectId; return $this; }
}