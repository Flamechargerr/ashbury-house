using UnityEngine;
using UnityEngine.AI;

namespace SurvivalHouse
{
    [RequireComponent(typeof(NavMeshAgent))]
    public sealed class GrannyAI : MonoBehaviour
    {
        private enum State
        {
            Patrol,
            Investigate,
            Chase,
            Search
        }

        [Header("References")]
        [SerializeField] private PlayerController player;
        [SerializeField] private Transform eyePoint;
        [SerializeField] private Transform[] patrolPoints;

        [Header("Detection")]
        [SerializeField] private float sightDistance = 12f;
        [SerializeField] private float sightAngle = 75f;
        [SerializeField] private float catchDistance = 1.35f;
        [SerializeField] private LayerMask sightMask = ~0;

        [Header("Behavior")]
        [SerializeField] private float patrolWait = 1.5f;
        [SerializeField] private float searchDuration = 4f;
        [SerializeField] private float chaseMemory = 3f;

        private NavMeshAgent agent;
        private State state;
        private int patrolIndex;
        private float waitUntil;
        private float searchUntil;
        private float lastSawPlayerTime;
        private Vector3 lastKnownPlayerPosition;

        private void Awake()
        {
            agent = GetComponent<NavMeshAgent>();
        }

        private void OnEnable()
        {
            NoiseSystem.NoiseEmitted += OnNoise;
        }

        private void OnDisable()
        {
            NoiseSystem.NoiseEmitted -= OnNoise;
        }

        private void Start()
        {
            GoToNextPatrolPoint();
        }

        private void Update()
        {
            if (GameManager.Instance != null && GameManager.Instance.IsGameOver)
            {
                agent.isStopped = true;
                return;
            }

            agent.isStopped = false;

            bool canSeePlayer = CanSeePlayer();
            if (canSeePlayer)
            {
                lastSawPlayerTime = Time.time;
                lastKnownPlayerPosition = player.transform.position;
                state = State.Chase;
            }

            if (Vector3.Distance(transform.position, player.transform.position) <= catchDistance && (canSeePlayer || !player.IsHidden))
            {
                GameManager.Instance.PlayerCaught();
                return;
            }

            switch (state)
            {
                case State.Patrol:
                    TickPatrol();
                    break;
                case State.Investigate:
                    TickInvestigate();
                    break;
                case State.Chase:
                    TickChase();
                    break;
                case State.Search:
                    TickSearch();
                    break;
            }
        }

        public void ResetTo(Transform spawn)
        {
            agent.Warp(spawn.position);
            transform.rotation = spawn.rotation;
            state = State.Patrol;
            GoToNextPatrolPoint();
        }

        private void OnNoise(NoiseEvent noiseEvent)
        {
            if (!isActiveAndEnabled)
            {
                return;
            }

            float distance = Vector3.Distance(transform.position, noiseEvent.Position);
            if (distance > noiseEvent.Radius)
            {
                return;
            }

            lastKnownPlayerPosition = noiseEvent.Position;
            state = State.Investigate;
            agent.SetDestination(lastKnownPlayerPosition);
        }

        private bool CanSeePlayer()
        {
            if (player == null)
            {
                return false;
            }

            Vector3 target = player.PlayerCamera.transform.position;
            Vector3 toPlayer = target - eyePoint.position;
            if (toPlayer.magnitude > sightDistance)
            {
                return false;
            }

            if (Vector3.Angle(transform.forward, toPlayer.normalized) > sightAngle * 0.5f)
            {
                return false;
            }

            if (Physics.Raycast(eyePoint.position, toPlayer.normalized, out RaycastHit hit, sightDistance, sightMask, QueryTriggerInteraction.Ignore))
            {
                return hit.collider.GetComponentInParent<PlayerController>() != null;
            }

            return false;
        }

        private void TickPatrol()
        {
            if (patrolPoints == null || patrolPoints.Length == 0)
            {
                return;
            }

            if (!agent.pathPending && agent.remainingDistance <= agent.stoppingDistance)
            {
                if (waitUntil <= 0f)
                {
                    waitUntil = Time.time + patrolWait;
                }
                else if (Time.time >= waitUntil)
                {
                    waitUntil = 0f;
                    GoToNextPatrolPoint();
                }
            }
        }

        private void TickInvestigate()
        {
            if (!agent.pathPending && agent.remainingDistance <= agent.stoppingDistance)
            {
                state = State.Search;
                searchUntil = Time.time + searchDuration;
            }
        }

        private void TickChase()
        {
            agent.SetDestination(player.transform.position);
            if (player.IsHidden && Time.time - lastSawPlayerTime > 0.2f)
            {
                GameManager.Instance.PlayerCaught();
                return;
            }

            if (Time.time - lastSawPlayerTime > chaseMemory)
            {
                state = State.Search;
                searchUntil = Time.time + searchDuration;
                agent.SetDestination(lastKnownPlayerPosition);
            }
        }

        private void TickSearch()
        {
            if (Time.time >= searchUntil)
            {
                state = State.Patrol;
                GoToNextPatrolPoint();
            }
        }

        private void GoToNextPatrolPoint()
        {
            if (patrolPoints == null || patrolPoints.Length == 0)
            {
                return;
            }

            agent.SetDestination(patrolPoints[patrolIndex].position);
            patrolIndex = (patrolIndex + 1) % patrolPoints.Length;
        }
    }
}
