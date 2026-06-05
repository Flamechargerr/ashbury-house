using UnityEngine;

namespace SurvivalHouse
{
    public sealed class HidingSpot : Interactable
    {
        [SerializeField] private Transform hidePoint;
        [SerializeField] private Transform exitPoint;
        [SerializeField] private string hidingLabel = "Hide";

        public PlayerController Occupant { get; private set; }

        private void Start()
        {
            SetPrompt(hidingLabel);
        }

        public override void Interact(PlayerController player)
        {
            if (Occupant == null)
            {
                Occupant = player;
                player.EnterHidingSpot(this, hidePoint);
            }
        }

        public void Exit(PlayerController player)
        {
            if (Occupant != player)
            {
                return;
            }

            Occupant = null;
            player.ExitHidingSpot(exitPoint);
        }
    }
}
