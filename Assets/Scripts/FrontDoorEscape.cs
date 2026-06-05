using UnityEngine;

namespace SurvivalHouse
{
    public sealed class FrontDoorEscape : Interactable
    {
        [SerializeField] private DoorLock[] locks;

        private void Start()
        {
            SetPrompt("Escape");
        }

        public override void Interact(PlayerController player)
        {
            foreach (DoorLock doorLock in locks)
            {
                if (doorLock != null && !doorLock.IsUnlocked)
                {
                    UIController.Instance?.FlashMessage("The front door is still blocked");
                    return;
                }
            }

            GameManager.Instance.WinGame();
        }
    }
}
