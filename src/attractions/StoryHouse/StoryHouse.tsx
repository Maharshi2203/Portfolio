import { useFrame } from '@react-three/fiber'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import { useEffect, useMemo, useRef } from 'react'
import type { Group } from 'three'
import { content } from '../../data/content'
import { datesOf } from '../../data/dates'
import type { TimelineEntry } from '../../data/types'
import { readyTours, useParkStore } from '../../store/useParkStore'
import { Merged, mergeParts } from '../../world/Merged'
import { Sign } from '../../world/Sign'
import { SignBoard } from '../../world/SignBoard'
import type { AttractionProps } from '../AttractionModel'
import { useClickable } from '../useClickable'
import { Board, type BoardBlock } from './Board'
import { PORCH_COLUMNS, PORCH_FLOOR, shell, shellLights, walls } from './exterior'
import { furniture, furnitureLights, obstacles } from './interior'
import { DOOR_Z, getRoom, HOUSE, type RoomId } from './rooms'
import { buildWall, panes, wallColliders } from './walls'

const { halfWidth, halfDepth, hall, floor, ceiling } = HOUSE
const { profile, projects, skillGroups, timeline, funFacts } = content

const outside = [...shell, ...walls.flatMap(buildWall)]
const glass = walls.flatMap(panes)
const solids = walls.flatMap(wallColliders)
const inside = furniture(floor)
const insideLights = furnitureLights(floor)

const entries = (kind: TimelineEntry['kind']): BoardBlock[] =>
  timeline
    .filter((entry) => entry.kind === kind)
    .map((entry) => ({
      heading: entry.title,
      note: [entry.organisation, datesOf(entry)].filter(Boolean).join(', '),
      text: entry.achievement,
    }))
const or = (blocks: BoardBlock[], missing: string) => (blocks.length ? blocks : [{ text: missing }])

const boards: Record<Exclude<RoomId, 'hall'>, BoardBlock[]> = {
  about: or(
    profile.bio.map((text) => ({ text })),
    '[ADD YOUR BIO]',
  ),
  experience: or(entries('experience'), '[ADD YOUR EXPERIENCE]'),
  education: or(entries('education'), '[ADD YOUR EDUCATION]'),
  skills: or(
    skillGroups.map(({ title, skills }) => ({ heading: title, text: skills.join(', ') })),
    '[ADD YOUR SKILLS]',
  ),
}
const projectList = or(
  projects.map(({ title, tech }) => ({ heading: title, text: tech.slice(0, 3).join(', ') })),
  '[ADD YOUR PROJECTS]',
)
const greeting: BoardBlock[] = [{ heading: profile.role, text: profile.tagline }]
const facts: BoardBlock[] = funFacts.map((text) => ({ text }))

const BOARD_Y = floor + 1.72
const BOARD_HEIGHT = 2.15
/** Beyond this, nobody can make out what is inside. */
const SEEN_FROM = 46

/** A house to walk into: a hall with four rooms, each telling part of the story. */
export default function StoryHouse({ attraction }: AttractionProps) {
  const [x, z] = attraction.position
  const visit = useParkStore((state) => state.visit)
  const clickable = useClickable(() => visit('story-house'))
  const indoors = useRef<Group>(null)
  const windows = useMemo(() => mergeParts(glass), [])
  useEffect(() => () => windows.dispose(), [windows])

  // Until the house has downloaded, visiting opens its panel instead.
  useEffect(() => {
    readyTours.add('story-house')
    return () => {
      readyTours.delete('story-house')
    }
  }, [])

  useFrame(({ camera }) => {
    if (!indoors.current) return
    indoors.current.visible = Math.hypot(camera.position.x - x, camera.position.z - z) < SEEN_FROM
  })

  return (
    <RigidBody type="fixed" colliders={false} position={[x, 0, z]}>
      <CuboidCollider args={[halfWidth, floor / 2, halfDepth]} position={[0, floor / 2, 0]} friction={0.5} />
      <CuboidCollider
        args={[PORCH_FLOOR.half, floor / 2, PORCH_FLOOR.deep / 2]}
        position={[0, floor / 2, PORCH_FLOOR.z]}
        friction={0.5}
      />
      {solids.map(({ position, size }, index) => (
        <CuboidCollider
          key={index}
          args={[size[0] / 2, size[1] / 2, size[2] / 2]}
          position={position}
          friction={0.1}
        />
      ))}
      {obstacles.map(({ x: across, z: deep, half }, index) => (
        <CuboidCollider key={index} args={half} position={[across, floor + half[1], deep]} friction={0.1} />
      ))}
      {PORCH_COLUMNS.map(([across, deep]) => (
        <CylinderCollider key={across} args={[1.5, 0.18]} position={[across, 1.5, deep]} friction={0.1} />
      ))}
      {[-1, 1].map((side) => (
        <group key={side}>
          <CuboidCollider args={[0.5, 0.6, 0.08]} position={[side * 1.9, 0.6, PORCH_COLUMNS[0][1]]} />
          <CuboidCollider
            args={[3.7, 0.5, 0.35]}
            position={[side * 5.45, 0.5, halfDepth + 5.1]}
            friction={0.1}
          />
        </group>
      ))}

      <group {...clickable}>
        <Merged parts={outside} roughness={0.78} />
        <Merged parts={shellLights} glow />
        <mesh geometry={windows}>
          <meshStandardMaterial
            color="#dff3fa"
            transparent
            opacity={0.16}
            roughness={0.05}
            metalness={0.3}
            depthWrite={false}
          />
        </mesh>
        <SignBoard
          text={attraction.name}
          color={attraction.color}
          position={[0, 5.35, halfDepth + 2.5]}
          scale={0.78}
        />
      </group>

      <group ref={indoors}>
        <Merged parts={inside} roughness={0.7} />
        <Merged parts={insideLights} glow />
        <Board
          title={profile.name}
          blocks={greeting}
          width={1.9}
          height={1.05}
          color="#c8243f"
          position={[hall - 0.17, BOARD_Y + 0.28, 0]}
          turn={-Math.PI / 2}
        />
        <Board
          title="Projects"
          blocks={projectList}
          columns={2}
          width={3.6}
          height={2.35}
          color="#c8243f"
          position={[0, BOARD_Y, -halfDepth + 0.17]}
          turn={0}
        />
        <Board
          title={getRoom('about').topic}
          blocks={boards.about}
          width={4}
          height={BOARD_HEIGHT}
          color="#e88a2d"
          position={[-halfWidth + 0.17, BOARD_Y, 3.2]}
          turn={Math.PI / 2}
        />
        <Board
          title={getRoom('experience').topic}
          blocks={boards.experience}
          width={3.9}
          height={BOARD_HEIGHT}
          color="#128a8c"
          position={[-halfWidth + 0.17, BOARD_Y, -2.7]}
          turn={Math.PI / 2}
        />
        <Board
          title={getRoom('education').topic}
          blocks={boards.education}
          width={3.9}
          height={BOARD_HEIGHT}
          color="#8a5bb0"
          position={[halfWidth - 0.17, BOARD_Y, 2.7]}
          turn={-Math.PI / 2}
        />
        <Board
          title={getRoom('skills').topic}
          blocks={boards.skills}
          columns={2}
          width={4}
          height={BOARD_HEIGHT}
          color="#ffc93c"
          position={[halfWidth - 0.17, BOARD_Y, -3.2]}
          turn={-Math.PI / 2}
        />
        {facts.length > 0 && (
          <Board
            title="Fun facts"
            blocks={facts}
            width={1.7}
            height={0.95}
            color="#ffc93c"
            position={[-5.6, floor + 2.1, 0.17]}
            turn={0}
          />
        )}
        {/* The name of each room, over its doorway */}
        {(['about', 'experience', 'education', 'skills'] as const).map((id) => {
          const { topic, west, north } = getRoom(id)
          const left = west < 0
          return (
            <group
              key={id}
              position={[
                (left ? -1 : 1) * (hall - 0.16),
                floor + ceiling - 0.42,
                north < 0 ? -DOOR_Z : DOOR_Z,
              ]}
              rotation-y={left ? Math.PI / 2 : -Math.PI / 2}
            >
              <Sign text={topic} width={1.5} height={0.34} color="#fff6e0" background="#0c5c5e" />
            </group>
          )
        })}
      </group>
    </RigidBody>
  )
}
