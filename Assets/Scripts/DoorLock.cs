using UnityEngine;

namespace SurvivalHouse
{
    public sealed class DoorLock : Interactable
    {
        [SerializeField] private ItemType requiredItem;
        [SerializeField] private string lockedLabel = "Locked";
        [SerializeField] private string unlockedLabel = "Open";
        [SerializeField] private GameObject obstacleVisual;
        [SerializeField] private Collider blockingCollider;
        [SerializeField] private float useNoiseRadius = 9f;

        public bool IsUnlocked { get; private set; }

        private void Start()
        {
            RefreshPrompt();
        }

        public override void Interact(PlayerController player)
        {
            if (IsUnlocked)
            {
                return;
            }

            if (!player.Inventory.Consume(requiredItem))
            {
                UIController.Instance?.FlashMessage($"Needs {ReadableName(requiredItem)}");
                return;
            }

            IsUnlocked = true;
            if (obstacleVisual != null)
            {
                obstacleVisual.SetActive(false);
            }

            if (blockingCollider != null)
            {
                blockingCollider.enabled = false;
            }

            NoiseSystem.Emit(transform.position, useNoiseRadius, $"Used {requiredItem}");
            UIController.Instance?.FlashMessage($"{lockedLabel} removed");
            RefreshPrompt();
        }

        private void RefreshPrompt()
        {
            SetPrompt(IsUnlocked ? unlockedLabel : $"{lockedLabel} ({ReadableName(requiredItem)})");
        }

        private static string ReadableName(ItemType itemType)
        {
            return itemType switch
            {
                ItemType.PadlockKey => "Padlock Key",
                ItemType.Hammer => "Hammer",
                ItemType.Pliers => "Pliers",
                _ => "Item"
            };
        }
    }
}
