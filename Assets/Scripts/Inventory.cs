using UnityEngine;

namespace SurvivalHouse
{
    public sealed class Inventory : MonoBehaviour
    {
        [SerializeField] private Transform holdSocket;
        [SerializeField] private float dropForwardOffset = 1.2f;
        [SerializeField] private float dropImpulse = 1.5f;

        public ItemPickup HeldItem { get; private set; }
        public ItemType HeldType => HeldItem != null ? HeldItem.ItemType : ItemType.None;

        public bool TryPickUp(ItemPickup item)
        {
            if (HeldItem != null || item == null)
            {
                return false;
            }

            HeldItem = item;
            HeldItem.AttachTo(holdSocket);
            UIController.Instance?.SetInventory(HeldItem.DisplayName);
            return true;
        }

        public bool Consume(ItemType requiredType)
        {
            if (HeldType != requiredType)
            {
                return false;
            }

            Destroy(HeldItem.gameObject);
            HeldItem = null;
            UIController.Instance?.SetInventory(null);
            return true;
        }

        public void DropHeld(Transform view)
        {
            if (HeldItem == null)
            {
                return;
            }

            ItemPickup item = HeldItem;
            HeldItem = null;
            UIController.Instance?.SetInventory(null);

            Vector3 dropPosition = view.position + view.forward * dropForwardOffset;
            item.Drop(dropPosition, view.forward * dropImpulse);
        }
    }
}
