using UnityEngine;

namespace SurvivalHouse
{
    public sealed class CreakyFloorboard : MonoBehaviour
    {
        [SerializeField] private float noiseRadius = 12f;
        [SerializeField] private float cooldown = 2f;

        private float nextNoiseTime;

        private void OnTriggerEnter(Collider other)
        {
            if (Time.time < nextNoiseTime || !other.GetComponentInParent<PlayerController>())
            {
                return;
            }

            nextNoiseTime = Time.time + cooldown;
            NoiseSystem.Emit(transform.position, noiseRadius, "Creaky floorboard");
            UIController.Instance?.FlashMessage("Creak");
        }
    }
}
