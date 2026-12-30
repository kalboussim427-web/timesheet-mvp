<?php

namespace App\Controller\Api;

use App\Entity\Project;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api')]
class ProjectController extends AbstractController
{
    #[Route('/projects', methods: ['GET'])]
    public function list(Request $req, EntityManagerInterface $em): JsonResponse
    {
        $actorId = (int) $req->query->get('actorId', 0);
        $actor = $actorId > 0 ? $em->getRepository(User::class)->find($actorId) : null;

        $projects = $em->getRepository(Project::class)->findBy([], ['id' => 'ASC']);

        if ($actor && in_array('ROLE_COLLABORATEUR', $actor->getRoles(), true)) {
            $spec = $actor->getSpecialty();
            $projects = array_values(array_filter(
                $projects,
                fn(Project $p) => $p->getSpecialty() === 'mixte' || ($spec !== null && $p->getSpecialty() === $spec)
            ));
        }

        return $this->json(array_map(fn(Project $p) => [
            'id' => $p->getId(),
            'title' => $p->getTitle(),
            'status' => $p->getStatus(),
            'budgetHours' => $p->getBudgetHours(),
            'clientId' => $p->getClientId(),
            'specialty' => $p->getSpecialty(),
        ], $projects));
    }
}