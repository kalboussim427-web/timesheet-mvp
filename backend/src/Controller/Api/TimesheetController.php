<?php

namespace App\Controller\Api;

use App\Entity\Project;
use App\Entity\Timesheet;
use App\Entity\User;
use Doctrine\ORM\EntityManagerInterface;
use Symfony\Bundle\FrameworkBundle\Controller\AbstractController;
use Symfony\Component\HttpFoundation\JsonResponse;
use Symfony\Component\HttpFoundation\Request;
use Symfony\Component\Routing\Attribute\Route;

#[Route('/api')]
class TimesheetController extends AbstractController
{
    #[Route('/timesheets', methods: ['GET'])]
    public function list(Request $req, EntityManagerInterface $em): JsonResponse
    {
        $actorId = (int) $req->query->get('actorId', 0);
        $actor = $actorId > 0 ? $em->getRepository(User::class)->find($actorId) : null;
        if (!$actor) {
            return $this->json(['error' => 'Unauthorized'], 401);
        }

        $roles = $actor->getRoles();
        $tsRepo = $em->getRepository(Timesheet::class);
        $userRepo = $em->getRepository(User::class);
        $projRepo = $em->getRepository(Project::class);

        if (in_array('ROLE_ADMIN', $roles, true)) {
            $items = $tsRepo->findBy([], ['id' => 'DESC']);
        } elseif (in_array('ROLE_MANAGER', $roles, true)) {
            $team = $userRepo->findBy(['managerId' => $actor->getId()]);
            $teamIds = array_values(array_unique(array_merge(
                [$actor->getId()],
                array_map(fn(User $u) => $u->getId(), $team)
            )));
            $items = $tsRepo->findBy(['userId' => $teamIds], ['id' => 'DESC']);
        } else {
            $items = $tsRepo->findBy(['userId' => $actor->getId()], ['id' => 'DESC']);
        }

        $projectsById = [];
        foreach ($projRepo->findAll() as $p) {
            $projectsById[$p->getId()] = $p->getTitle();
        }

        return $this->json(array_map(fn(Timesheet $t) => [
            'id' => $t->getId(),
            'userId' => $t->getUserId(),
            'projectId' => $t->getProjectId(),
            'projectTitle' => $projectsById[$t->getProjectId()] ?? null,
            'workDate' => $t->getWorkDate()->format('Y-m-d'),
            'description' => $t->getDescription(),
            'billable' => $t->isBillable(),
            'status' => $t->getStatus(),
        ], $items));
    }

    #[Route('/timesheets', methods: ['POST'])]
    public function create(Request $req, EntityManagerInterface $em): JsonResponse
    {
        $data = json_decode($req->getContent(), true) ?? [];
        $actorId = (int) ($req->query->get('actorId') ?? $data['actorId'] ?? 0);
        $actor = $actorId > 0 ? $em->getRepository(User::class)->find($actorId) : null;
        if (!$actor) {
            return $this->json(['error' => 'Unauthorized'], 401);
        }

        $projectId = (int) ($data['projectId'] ?? 0);
        $project = $em->getRepository(Project::class)->find($projectId);
        if (!$project) {
            return $this->json(['error' => 'Project not found'], 404);
        }

        $workDateStr = (string) ($data['workDate'] ?? 'today');
        try {
            $workDate = new \DateTimeImmutable($workDateStr);
        } catch (\Throwable) {
            $workDate = new \DateTimeImmutable('today');
        }

        $ts = new Timesheet();
        $ts->setUserId((int) $actor->getId());
        $ts->setProjectId((int) $project->getId());
        $ts->setWorkDate($workDate);
        $ts->setDescription((string) ($data['description'] ?? ''));
        $ts->setBillable((bool) ($data['billable'] ?? true));
        $ts->setStatus('draft');

        $em->persist($ts);
        $em->flush();

        return $this->json([
            'id' => $ts->getId(),
            'userId' => $ts->getUserId(),
            'projectId' => $ts->getProjectId(),
            'workDate' => $ts->getWorkDate()->format('Y-m-d'),
            'description' => $ts->getDescription(),
            'billable' => $ts->isBillable(),
            'status' => $ts->getStatus(),
        ], 201);
    }

    #[Route('/timesheets/{id}', methods: ['PATCH'])]
    public function patch(int $id, Request $req, EntityManagerInterface $em): JsonResponse
    {
        $data = json_decode($req->getContent(), true) ?? [];
        $actorId = (int) ($req->query->get('actorId') ?? $data['actorId'] ?? 0);
        $actor = $actorId > 0 ? $em->getRepository(User::class)->find($actorId) : null;
        if (!$actor) {
            return $this->json(['error' => 'Unauthorized'], 401);
        }

        $ts = $em->getRepository(Timesheet::class)->find($id);
        if (!$ts) {
            return $this->json(['error' => 'Not found'], 404);
        }

        if ($ts->getStatus() === 'approved') {
            return $this->json(['error' => 'Approved timesheet is locked'], 409);
        }

        $status = (string) ($data['status'] ?? '');
        $roles = $actor->getRoles();

        if (in_array('ROLE_MANAGER', $roles, true) && in_array($status, ['approved', 'rejected'], true)) {
            $owner = $em->getRepository(User::class)->find($ts->getUserId());
            if (!$owner || ($owner->getId() !== $actor->getId() && $owner->getManagerId() !== $actor->getId())) {
                return $this->json(['error' => 'Not your team'], 403);
            }
            $ts->setStatus($status);
        } elseif ($ts->getUserId() === $actor->getId() && $status === 'submitted') {
            $ts->setStatus('submitted');
        } else {
            return $this->json(['error' => 'Forbidden'], 403);
        }

        $em->flush();

        return $this->json([
            'id' => $ts->getId(),
            'status' => $ts->getStatus(),
        ]);
    }
}