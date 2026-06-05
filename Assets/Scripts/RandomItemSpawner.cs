using System.Collections.Generic;
using UnityEngine;

namespace SurvivalHouse
{
    public sealed class RandomItemSpawner : MonoBehaviour
    {
        [SerializeField] private ItemPickup[] itemPrefabs;
        [SerializeField] private Transform[] spawnPoints;

        private void Start()
        {
            List<Transform> available = new(spawnPoints);

            foreach (ItemPickup prefab in itemPrefabs)
            {
                if (prefab == null || available.Count == 0)
                {
                    continue;
                }

                int index = Random.Range(0, available.Count);
                Transform spawn = available[index];
                available.RemoveAt(index);
                ItemPickup item = Instantiate(prefab, spawn.position, spawn.rotation);
                item.gameObject.SetActive(true);
            }
        }
    }
}
