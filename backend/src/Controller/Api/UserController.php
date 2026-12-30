<?php

namespace App\Controller\Api;

use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api')]
class UserController extends AbstractController
{
    #[Route('/users', methods: ['GET'])]
    public function list(Request $req, EntityManagerInterface $em): JsonResponse
    {
        $actor = $this->resolveActor($req, $em);
        if (!$actor) {
            return $this->json(['error' => 'Unauthorized'], 401);
        }

        $roles = $actor->getRoles();
        $repo = $em->getRepository(User::class);

        if (in_array('ROLE_ADMIN', $roles, true)) {
            $users = $repo->findBy([], ['id' => 'ASC']);
        } elseif (in_array('ROLE_MANAGER', $roles, true)) {
            $users = $repo->findBy(['managerId' => $actor->getId()], ['id' => 'ASC']);
        } else {
            return $this->json(['error' => 'Forbidden'], 403);
        }

        return $this->json(array_map(fn(User $u) => [
            'id' => $u->getId(),
            'email' => $u->getEmail(),
            'fullName' => $u->getFullName(),
            'roles' => $u->getRoles(),
            'managerId' => $u->getManagerId(),
            'specialty' => $u->getSpecialty(),
        ], $users));
    }

    #[Route('/users', methods: ['POST'])]
    public function create(Request $req, EntityManagerInterface $em): JsonResponse
    {
        $data = json_decode($req->getContent(), true) ?? [];
        $actor = $this->resolveActor($req, $em, $data);
        if (!$actor) {
            return $this->json(['error' => 'Unauthorized'], 401);
        }

        $actorRoles = $actor->getRoles();
        $requestedRoles = $data['roles'] ?? [];
        $targetRole = (string) ($requestedRoles[0] ?? 'ROLE_COLLABORATEUR');

        $email = strtolower(trim((string) ($data['email'] ?? '')));
        $fullName = trim((string) ($data['fullName'] ?? ''));
        $password = (string) ($data['password'] ?? '');

        if ($email === '' || $fullName === '' || $password === '') {
            return $this->json(['error' => 'Missing required fields'], 400);
        }

        if ($em->getRepository(User::class)->findOneBy(['email' => $email])) {
            return $this->json(['error' => 'Email already exists'], 409);
        }

        if (in_array('ROLE_ADMIN', $actorRoles, true)) {
            if ($targetRole !== 'ROLE_MANAGER') {
                return $this->json(['error' => 'Admin can only create managers'], 403);
            }
            $managerId = $actor->getId();
            $specialty = null;
        } elseif (in_array('ROLE_MANAGER', $actorRoles, true)) {
            if (!in_array($targetRole, ['ROLE_COLLABORATEUR', 'ROLE_SECRETARIAT'], true)) {
                return $this->json(['error' => 'Manager can only create collaborators or secretariat'], 403);
            }
            $managerId = $actor->getId();
            if ($targetRole === 'ROLE_COLLABORATEUR') {
                $spec = (string) ($data['specialty'] ?? 'avocat');
                $specialty = in_array($spec, ['avocat', 'comptable', 'auditeur'], true) ? $spec : 'avocat';
            } else {
                $specialty = null;
            }
        } else {
            return $this->json(['error' => 'Forbidden'], 403);
        }

        $user = new User();
        $user->setEmail($email);
        $user->setFullName($fullName);
        $user->setPassword($password);
        $user->setRoles([$targetRole]);
        $user->setManagerId($managerId);
        $user->setSpecialty($specialty);

        $em->persist($user);
        $em->flush();

        return $this->json([
            'id' => $user->getId(),
            'email' => $user->getEmail(),
            'fullName' => $user->getFullName(),
            'roles' => $user->getRoles(),
            'managerId' => $user->getManagerId(),
            'specialty' => $user->getSpecialty(),
        ], 201);
    }

    private function resolveActor(Request $req, EntityManagerInterface $em, array $data = []): ?User
    {
        $id = (int) ($req->query->get('actorId') ?? $data['actorId'] ?? $data['creatorId'] ?? 0);
        return $id > 0 ? $em->getRepository(User::class)->find($id) : null;
    }
}