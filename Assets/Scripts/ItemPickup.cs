using UnityEngine;

namespace SurvivalHouse
{
    [RequireComponent(typeof(Collider))]
    public sealed class ItemPickup : Interactable
    {
        [SerializeField] private ItemType itemType;
        [SerializeField] private string displayName = "Item";
        [SerializeField] private float dropNoiseRadius = 10f;

        public ItemType ItemType => itemType;
        public string DisplayName => displayName;

        private Rigidbody body;

        private void Awake()
        {
            body = GetComponent<Rigidbody>();
            SetPrompt($"Pick up {displayName}");
        }

        public override void Interact(PlayerController player)
        {
            player.Inventory.TryPickUp(this);
        }

        public void AttachTo(Transform socket)
        {
            gameObject.SetActive(true);
            transform.SetParent(socket, false);
            transform.localPosition = Vector3.zero;
            transform.localRotation = Quaternion.identity;

            if (body != null)
            {
                body.isKinematic = true;
                body.detectCollisions = false;
            }

            Collider itemCollider = GetComponent<Collider>();
            itemCollider.enabled = false;
        }

        public void Drop(Vector3 position, Vector3 impulse)
        {
            transform.SetParent(null);
            transform.position = position;

            Collider itemCollider = GetComponent<Collider>();
            itemCollider.enabled = true;

            if (body != null)
            {
                body.isKinematic = false;
                body.detectCollisions = true;
                body.linearVelocity = Vector3.zero;
                body.AddForce(impulse, ForceMode.Impulse);
            }

            NoiseSystem.Emit(position, dropNoiseRadius, "Dropped item");
        }
    }
}
