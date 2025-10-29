import { reactive, ref } from "vue";

export function useGroupManagement(params: {
  placedItems: any;
  getGroupMemberIds: (groupName: string) => any[];
  confirmDeleteGroup: any;
}) {
  const { placedItems, getGroupMemberIds, confirmDeleteGroup } = params;

  const openGroups = reactive<Record<string, boolean>>({});
  const showDeleteGroupModal = ref(false);
  const modalGroupName = ref("");

  const toggleGroupPanel = (groupName: string) => {
    openGroups[groupName] = !openGroups[groupName];
  };

  const isGroupOpen = (groupName: string) => !!openGroups[groupName];

  const promptDeleteGroup = (groupName: string) => {
    modalGroupName.value = groupName;
    showDeleteGroupModal.value = true;
  };

  const cancelDeleteGroup = () => {
    showDeleteGroupModal.value = false;
    modalGroupName.value = "";
  };

  const handleConfirmDeleteGroup = async (deleteItems: boolean) => {
    const groupName = modalGroupName.value;
    await confirmDeleteGroup(groupName, deleteItems);
    showDeleteGroupModal.value = false;
    modalGroupName.value = "";
  };

  const selectGroupMembers = (
    groupName: string,
    selectedIdsRef: any,
    selectedComponentRef: any,
    activeTabRef: any
  ) => {
    selectedIdsRef.value = getGroupMemberIds(groupName);
    if (selectedIdsRef.value.length === 1) {
      const id = selectedIdsRef.value[0];
      selectedComponentRef.value =
        placedItems.value.find((it: any) => it.config.id === id) || null;
      activeTabRef.value = "config";
    } else {
      selectedComponentRef.value = null;
    }
  };

  return {
    openGroups,
    showDeleteGroupModal,
    modalGroupName,
    toggleGroupPanel,
    isGroupOpen,
    promptDeleteGroup,
    cancelDeleteGroup,
    handleConfirmDeleteGroup,
    selectGroupMembers,
  };
}
