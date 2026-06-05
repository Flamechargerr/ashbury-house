using System.Collections;
using UnityEngine;

namespace SurvivalHouse
{
    public sealed class GameManager : MonoBehaviour
    {
        public static GameManager Instance { get; private set; }

        [SerializeField] private PlayerController player;
        [SerializeField] private GrannyAI antagonist;
        [SerializeField] private Transform playerSpawn;
        [SerializeField] private Transform antagonistSpawn;
        [SerializeField] private bool practiceMode;
        [SerializeField] private int maxDays = 5;
        [SerializeField] private float resetDelay = 1.6f;

        public int CurrentDay { get; private set; } = 1;
        public bool IsGameOver { get; private set; }
        public bool PracticeMode => practiceMode;

        private void Awake()
        {
            Instance = this;
        }

        private void Start()
        {
            ApplyPracticeMode();
            UIController.Instance?.SetDay(CurrentDay, maxDays);
            UIController.Instance?.SetPractice(practiceMode);
        }

        private void Update()
        {
            if (Input.GetKeyDown(KeyCode.P))
            {
                SetPracticeMode(!practiceMode);
            }
        }

        public void SetPracticeMode(bool enabled)
        {
            practiceMode = enabled;
            ApplyPracticeMode();
            UIController.Instance?.SetPractice(practiceMode);
        }

        public void PlayerCaught()
        {
            if (IsGameOver || practiceMode)
            {
                return;
            }

            StartCoroutine(CaughtRoutine());
        }

        public void WinGame()
        {
            IsGameOver = true;
            player.SetInputLocked(true);
            antagonist.enabled = false;
            UIController.Instance?.ShowEnd("Escaped");
        }

        private IEnumerator CaughtRoutine()
        {
            IsGameOver = true;
            player.SetInputLocked(true);
            UIController.Instance?.FlashMessage("Caught");
            yield return new WaitForSeconds(resetDelay);

            CurrentDay++;
            if (CurrentDay > maxDays)
            {
                UIController.Instance?.ShowEnd("Game Over");
                yield break;
            }

            IsGameOver = false;
            player.SetInputLocked(false);
            player.TeleportTo(playerSpawn);
            antagonist.ResetTo(antagonistSpawn);
            UIController.Instance?.SetDay(CurrentDay, maxDays);
            UIController.Instance?.FlashMessage($"Day {CurrentDay}");
        }

        private void ApplyPracticeMode()
        {
            if (antagonist != null)
            {
                antagonist.gameObject.SetActive(!practiceMode);
            }
        }
    }
}
