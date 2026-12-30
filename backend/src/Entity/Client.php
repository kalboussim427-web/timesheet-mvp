<?php

namespace App\Entity;

use App\Repository\ClientRepository;
use Doctrine\ORM\Mapping as ORM;

#[ORM\Entity(repositoryClass: ClientRepository::class)]
#[ORM\Table(name: 'client')]
class Client
{
    #[ORM\Id]
    #[ORM\GeneratedValue]
    #[ORM\Column]
    private ?int $id = null;

    #[ORM\Column(length: 180)]
    private string $name = '';

    #[ORM\Column(length: 100, nullable: true)]
    private ?string $sector = null;

    #[ORM\Column(name: 'contact_email', length: 180, nullable: true)]
    private ?string $contactEmail = null;

    #[ORM\Column(name: 'hourly_rate', type: 'float', nullable: true)]
    private ?float $hourlyRate = null;

    public function getId(): ?int { return $this->id; }

    public function getName(): string { return $this->name; }
    public function setName(string $name): self { $this->name = $name; return $this; }

    public function getSector(): ?string { return $this->sector; }
    public function setSector(?string $sector): self { $this->sector = $sector; return $this; }

    public function getContactEmail(): ?string { return $this->contactEmail; }
    public function setContactEmail(?string $contactEmail): self { $this->contactEmail = $contactEmail; return $this; }

    public function getHourlyRate(): ?float { return $this->hourlyRate; }
    public function setHourlyRate(?float $hourlyRate): self { $this->hourlyRate = $hourlyRate; return $this; }
}