<?php

namespace App\Controller\Api;

use App\Entity\Client;
use App\Repository\ClientRepository;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api/clients', name: 'api_clients_')]
final class ClientController extends AbstractController
{
    #[Route('', name: 'list', methods: ['GET'])]
    public function list(ClientRepository $clientRepository): JsonResponse
    {
        $clients = $clientRepository->findAll();

        $data = array_map(static fn (Client $c): array => [
            'id' => $c->getId(),
            'name' => $c->getName(),
            'sector' => $c->getSector(),
            'contactEmail' => $c->getContactEmail(),
            'hourlyRate' => $c->getHourlyRate(),
        ], $clients);

        return $this->json($data);
    }

    #[Route('', name: 'create', methods: ['POST'])]
    public function create(Request $request, EntityManagerInterface $em): JsonResponse
    {
        $payload = json_decode($request->getContent(), true);
        if (!is_array($payload)) {
            return $this->json(['error' => 'JSON invalide.'], 400);
        }

        $name = trim((string) ($payload['name'] ?? ''));
        if ($name === '') {
            return $this->json(['error' => 'Le nom du client est obligatoire.'], 400);
        }

        $client = new Client();
        $client->setName($name);

        if (array_key_exists('sector', $payload) && $payload['sector'] !== null && $payload['sector'] !== '') {
            $client->setSector(trim((string) $payload['sector']));
        }

        if (array_key_exists('contactEmail', $payload) && $payload['contactEmail'] !== null && $payload['contactEmail'] !== '') {
            $client->setContactEmail(trim((string) $payload['contactEmail']));
        }

        if (array_key_exists('hourlyRate', $payload) && $payload['hourlyRate'] !== null && $payload['hourlyRate'] !== '') {
            $client->setHourlyRate((float) $payload['hourlyRate']);
        }

        $em->persist($client);
        $em->flush();

        return $this->json([
            'id' => $client->getId(),
            'name' => $client->getName(),
            'sector' => $client->getSector(),
            'contactEmail' => $client->getContactEmail(),
            'hourlyRate' => $client->getHourlyRate(),
        ], 201);
    }
}