<?php

namespace App\Entity;

use App\Repository\ProjectRepository;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: ProjectRepository::class)]
#[ORM\Table(name: 'project')]
class Project
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 180)]
    private string $title = '';

    #[ORM\Column(length: 50)]
    private string $status = 'active';

    #[ORM\Column(name: 'budget_hours', type: 'float', nullable: true)]
    private ?float $budgetHours = null;

    #[ORM\Column(name: 'client_id', nullable: true)]
    private ?int $clientId = null;

    #[ORM\Column(length: 30, options: ['default' => 'mixte'])]
    private string $specialty = 'mixte';

    public function getId(): ?int { return $this->id; }

    public function getTitle(): string { return $this->title; }
    public function setTitle(string $title): self { $this->title = $title; return $this; }

    public function getStatus(): string { return $this->status; }
    public function setStatus(string $status): self { $this->status = $status; return $this; }

    public function getBudgetHours(): ?float { return $this->budgetHours; }
    public function setBudgetHours(?float $budgetHours): self { $this->budgetHours = $budgetHours; return $this; }

    public function getClientId(): ?int { return $this->clientId; }
    public function setClientId(?int $clientId): self { $this->clientId = $clientId; return $this; }

    public function getSpecialty(): string { return $this->specialty; }
    public function setSpecialty(string $specialty): self { $this->specialty = $specialty; return $this; }
}