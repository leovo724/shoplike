package models

import "sync"

// BlockList is an in-memory, per-room blocklist.
// It resets on server restart; add a DB-backed store later if persistence is needed.
type BlockList struct {
	mu     sync.RWMutex
	blocks map[string]map[string]struct{} // roomId -> set of identities
}

func NewBlockList() *BlockList {
	return &BlockList{
		blocks: make(map[string]map[string]struct{}),
	}
}

// Block adds an identity to the blocklist for the given room.
func (b *BlockList) Block(roomId, identity string) {
	b.mu.Lock()
	defer b.mu.Unlock()
	if _, ok := b.blocks[roomId]; !ok {
		b.blocks[roomId] = make(map[string]struct{})
	}
	b.blocks[roomId][identity] = struct{}{}
}

// IsBlocked returns true if the identity is blocked from the given room.
func (b *BlockList) IsBlocked(roomId, identity string) bool {
	b.mu.RLock()
	defer b.mu.RUnlock()
	if identities, ok := b.blocks[roomId]; ok {
		_, blocked := identities[identity]
		return blocked
	}
	return false
}

// Clear removes all blocked identities for a room (call when the room is deleted).
func (b *BlockList) Clear(roomId string) {
	b.mu.Lock()
	defer b.mu.Unlock()
	delete(b.blocks, roomId)
}
